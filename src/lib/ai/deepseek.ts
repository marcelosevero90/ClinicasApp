import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { platformSettings } from '@/db/schema';
import { decryptSecret } from '@/lib/crypto';
import { formatCentsBRL } from '@/lib/validators';
import {
  buildFollowupWhatsappDefault,
  buildProposalWhatsappDefault,
  buildRecallWhatsappDefault,
} from '@/lib/notifications/whatsapp';

interface ResolvedAiConfig {
  enabled: boolean;
  apiKey: string | null;
  model: string;
}

export async function resolveDeepSeekConfig(): Promise<ResolvedAiConfig> {
  try {
    const db = await getDb();
    const [pset] = await db
      .select({
        aiEnabled: platformSettings.aiEnabled,
        deepseekApiKeyEnc: platformSettings.deepseekApiKeyEnc,
        deepseekModel: platformSettings.deepseekModel,
      })
      .from(platformSettings)
      .where(eq(platformSettings.id, 'default'))
      .limit(1);

    const enabled = pset ? Boolean(pset.aiEnabled) : true;
    const model = pset?.deepseekModel || process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-chat';
    if (!enabled) {
      return { enabled: false, apiKey: null, model };
    }

    if (pset?.deepseekApiKeyEnc) {
      try {
        const dec = decryptSecret(pset.deepseekApiKeyEnc).trim();
        if (dec) return { enabled: true, apiKey: dec, model };
      } catch {
        // Fallback para env
      }
    }

    const envKey = process.env.DEEPSEEK_API_KEY?.trim() || null;
    return { enabled: true, apiKey: envKey, model };
  } catch {
    return {
      enabled: true,
      apiKey: process.env.DEEPSEEK_API_KEY?.trim() || null,
      model: process.env.DEEPSEEK_MODEL?.trim() || 'deepseek-chat',
    };
  }
}

async function callDeepSeekJson<T>(input: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<T | null> {
  const cfg = await resolveDeepSeekConfig();
  if (!cfg.enabled || !cfg.apiKey) return null;

  try {
    const res = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: cfg.model,
        response_format: { type: 'json_object' },
        temperature: 0.35,
        max_tokens: input.maxTokens ?? 900,
        messages: [
          { role: 'system', content: input.systemPrompt },
          { role: 'user', content: input.userPrompt },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = String(data?.choices?.[0]?.message?.content ?? '').trim();
    if (!content) return null;
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

export async function generateProposalWithAI(input: {
  clinicName: string;
  segment: string;
  patientName: string;
  rawDictation: string;
  items: Array<{ name: string; quantity: number; unitPriceCents: number; description?: string }>;
  finalCents: number;
  installmentsCount: number;
  installmentValueCents: number;
  publicUrl?: string;
}): Promise<{
  title: string;
  summary: string;
  benefits: string[];
  riskOfDelay: string;
  careSteps: Array<{ step: string; detail: string }>;
  whatsappMessage: string;
  source: 'deepseek' | 'fallback';
}> {
  const itemLines = input.items
    .map(
      (i) =>
        `- ${i.quantity}x ${i.name} (${formatCentsBRL(i.unitPriceCents)} cada)${
          i.description ? ` — ${i.description}` : ''
        }`
    )
    .join('\n');

  const systemPrompt = `Você é um especialista sênior em comunicação ética e consultiva para clínicas (${input.segment}) no Brasil.
Transforme os dados técnicos do profissional em um Plano de Cuidado acolhedor, claro e persuasivo para o paciente leigo.
Regras éticas obrigatórias (CRO/CFM):
- NUNCA prometa resultado garantido ou "antes e depois" infalível.
- Use linguagem respeitosa, educativa, acolhedora e objetiva em português do Brasil.
- Não use jargão técnico sem explicar.
Responda APENAS um objeto JSON válido com esta estrutura exata:
{
  "title": "Título curto e atraente do plano (máx 60 chars)",
  "summary": "Resumo empático de 2 a 3 frases explicando o objetivo do tratamento",
  "benefits": ["benefício claro 1", "benefício claro 2", "benefício claro 3"],
  "riskOfDelay": "Explicação equilibrada e ética de por que é recomendável não adiar o cuidado (1 a 2 frases)",
  "careSteps": [
    {"step": "Etapa 1 — Nome", "detail": "O que acontece nesta fase"},
    {"step": "Etapa 2 — Nome", "detail": "O que acontece nesta fase"},
    {"step": "Etapa 3 — Nome", "detail": "Manutenção e acompanhamento"}
  ],
  "whatsappMessage": "Mensagem curta, calorosa e humana para enviar o link ao paciente no WhatsApp (inclua o placeholder {{LINK}} onde o link deve ficar)"
}`;

  const userPrompt = `Clínica: ${input.clinicName}
Segmento: ${input.segment}
Paciente: ${input.patientName}
Procedimentos:
${itemLines || '- Plano personalizado conforme avaliação'}
Valor final: ${formatCentsBRL(input.finalCents)} (até ${input.installmentsCount}x de ${formatCentsBRL(input.installmentValueCents)})
Anotações/ditado do profissional: ${input.rawDictation || 'Avaliação clínica realizada em consultório.'}`;

  const ai = await callDeepSeekJson<{
    title?: string;
    summary?: string;
    benefits?: string[];
    riskOfDelay?: string;
    careSteps?: Array<{ step?: string; detail?: string }>;
    whatsappMessage?: string;
  }>({ systemPrompt, userPrompt, maxTokens: 950 });

  const link = input.publicUrl || '{{LINK}}';

  if (ai?.title && ai?.summary && Array.isArray(ai.benefits) && ai.benefits.length > 0) {
    const rawWa =
      ai.whatsappMessage?.trim() ||
      buildProposalWhatsappDefault({
        patientName: input.patientName,
        clinicName: input.clinicName,
        title: ai.title,
        finalCents: input.finalCents,
        installmentsCount: input.installmentsCount,
        installmentValueCents: input.installmentValueCents,
        publicUrl: link,
      });

    return {
      title: ai.title.slice(0, 90),
      summary: ai.summary,
      benefits: ai.benefits.slice(0, 4).map((b) => String(b)),
      riskOfDelay:
        ai.riskOfDelay ||
        'Realizar o acompanhamento no momento recomendado ajuda a preservar a saúde e pode evitar intervenções mais complexas no futuro.',
      careSteps:
        Array.isArray(ai.careSteps) && ai.careSteps.length > 0
          ? ai.careSteps.slice(0, 5).map((s, idx) => ({
              step: String(s.step || `Etapa ${idx + 1}`),
              detail: String(s.detail || 'Acompanhamento individualizado em consultório.'),
            }))
          : [
              { step: 'Etapa 1 — Planejamento', detail: 'Confirmação dos exames e alinhamento das expectativas.' },
              { step: 'Etapa 2 — Tratamento', detail: 'Execução cuidadosa dos procedimentos definidos em avaliação.' },
              { step: 'Etapa 3 — Acompanhamento', detail: 'Retornos preventivos para manter resultados com segurança.' },
            ],
      whatsappMessage: rawWa.replaceAll('{{LINK}}', link),
      source: 'deepseek',
    };
  }

  // Fallback inteligente sem depender de rede/chave
  const mainName = input.items[0]?.name || 'Plano de Cuidado Personalizado';
  const fallbackTitle =
    input.items.length > 1 ? `${mainName} + ${input.items.length - 1} cuidado(s)` : mainName;
  const firstName = input.patientName.trim().split(/\s+/)[0] || input.patientName;

  return {
    title: fallbackTitle.slice(0, 80),
    summary: `${firstName}, este plano foi preparado pela equipe da ${input.clinicName} após sua avaliação para cuidar da sua saúde, conforto e autoestima com segurança e acompanhamento próximo.`,
    benefits: [
      'Plano individualizado focado em conforto, segurança e naturalidade.',
      'Acompanhamento direto com a equipe profissional em todas as etapas.',
      'Condições facilitadas de pagamento para você iniciar no seu tempo.',
    ],
    riskOfDelay:
      'Adiar os cuidados recomendados na avaliação pode favorecer a evolução gradual do quadro e demandar intervenções mais extensas no futuro.',
    careSteps: [
      {
        step: 'Etapa 1 — Confirmação e Agenda',
        detail: 'Escolha do melhor dia e horário para iniciar seu atendimento com tranquilidade.',
      },
      {
        step: 'Etapa 2 — Execução do Protocolo',
        detail: `Realização cuidadosa de ${input.items.map((i) => i.name).join(', ') || 'seu tratamento'}.`,
      },
      {
        step: 'Etapa 3 — Revisão e Manutenção',
        detail: 'Acompanhamento pós-procedimento e orientações para preservar seu resultado.',
      },
    ],
    whatsappMessage: buildProposalWhatsappDefault({
      patientName: input.patientName,
      clinicName: input.clinicName,
      title: fallbackTitle,
      finalCents: input.finalCents,
      installmentsCount: input.installmentsCount,
      installmentValueCents: input.installmentValueCents,
      publicUrl: link,
    }),
    source: 'fallback',
  };
}

export async function generateFollowupMessageWithAI(input: {
  clinicName: string;
  patientName: string;
  title: string;
  kind: 'followup' | 'recall';
  stage?: number;
  viewed?: boolean;
  publicUrl?: string;
}): Promise<{ message: string; source: 'deepseek' | 'fallback' }> {
  const link = input.publicUrl || '';
  const systemPrompt = `Você escreve mensagens curtas, humanas e acolhedoras de WhatsApp para clínicas médicas e odontológicas no Brasil.
Nunca seja insistente ou agressivo. Soe como uma recepcionista gentil e atenciosa.
Responda APENAS JSON válido: {"message": "..."}`;

  const userPrompt =
    input.kind === 'recall'
      ? `Clínica: ${input.clinicName}
Paciente: ${input.patientName}
Procedimento/retorno devido: ${input.title}
Escreva uma mensagem convidando para agendar a revisão/retorno sem parecer robótico.`
      : `Clínica: ${input.clinicName}
Paciente: ${input.patientName}
Proposta em aberto: ${input.title}
Etapa do acompanhamento: ${input.stage === 1 ? 'D+2 (primeiro contato)' : input.stage === 2 ? 'D+5 (facilitar dúvida/pagamento)' : 'D+15 (fechamento cordial sem pressão)'}
Paciente já abriu o link? ${input.viewed ? 'SIM' : 'NÃO'}
Link da proposta: ${link}
Inclua o link ao final da mensagem.`;

  const ai = await callDeepSeekJson<{ message?: string }>({
    systemPrompt,
    userPrompt,
    maxTokens: 320,
  });

  if (ai?.message?.trim()) {
    return { message: ai.message.trim(), source: 'deepseek' };
  }

  if (input.kind === 'recall') {
    return {
      message: buildRecallWhatsappDefault({
        patientName: input.patientName,
        clinicName: input.clinicName,
        procedureName: input.title,
      }),
      source: 'fallback',
    };
  }

  return {
    message: buildFollowupWhatsappDefault({
      patientName: input.patientName,
      clinicName: input.clinicName,
      title: input.title,
      stage: input.stage ?? 1,
      viewed: Boolean(input.viewed),
      publicUrl: link,
    }),
    source: 'fallback',
  };
}

export async function generateObjectionRepliesWithAI(input: {
  clinicName: string;
  segment: string;
  objective: string;
  patientMessage: string;
  proceduresSummary?: string;
}): Promise<{
  replies: Array<{ tone: string; label: string; text: string }>;
  source: 'deepseek' | 'fallback';
}> {
  const systemPrompt = `Você é um treinador comercial especialista em recepção (CRC) de clínicas odontológicas, médicas e estéticas no Brasil.
Crie exatamente 3 opções curtas e naturais de resposta para WhatsApp (prontas para enviar), sempre respeitando ética CRO/CFM e conduzindo para agendar a avaliação ou fechar o tratamento.
Responda APENAS JSON válido:
{
  "replies": [
    {"tone": "acolhedora", "label": "Acolhedora & Empática", "text": "..."},
    {"tone": "valor", "label": "Valor & Segurança", "text": "..."},
    {"tone": "agenda", "label": "Direta para Agendar", "text": "..."}
  ]
}`;

  const userPrompt = `Clínica: ${input.clinicName} (${input.segment})
Objetivo: ${input.objective}
Procedimentos da clínica: ${input.proceduresSummary || 'Consultas, avaliações e tratamentos personalizados'}
Mensagem do paciente: "${input.patientMessage}"`;

  const ai = await callDeepSeekJson<{
    replies?: Array<{ tone?: string; label?: string; text?: string }>;
  }>({ systemPrompt, userPrompt, maxTokens: 650 });

  if (ai?.replies && Array.isArray(ai.replies) && ai.replies.length >= 2) {
    return {
      replies: ai.replies.slice(0, 3).map((r, i) => ({
        tone: String(r.tone || ['acolhedora', 'valor', 'agenda'][i] || 'valor'),
        label: String(r.label || ['Acolhedora', 'Valor & Segurança', 'Fechar Horário'][i]),
        text: String(r.text || ''),
      })),
      source: 'deepseek',
    };
  }

  return {
    replies: [
      {
        tone: 'acolhedora',
        label: 'Acolhedora & Empática',
        text: `Entendo perfeitamente o seu ponto! Cada caso aqui na ${input.clinicName} é avaliado com calma para você se sentir seguro(a) em cada etapa. Posso te passar dois horários para conversarmos sem compromisso?`,
      },
      {
        tone: 'valor',
        label: 'Valor & Segurança',
        text: `É muito importante tirar essa dúvida mesmo! Na avaliação nós analisamos exatamente a sua necessidade para montar um plano sob medida e transparente, já com opções facilitadas de pagamento.`,
      },
      {
        tone: 'agenda',
        label: 'Direta para Agendar',
        text: `Consigo te encaixar ainda esta semana para você avaliar com o profissional e decidir com tranquilidade. Você prefere período da manhã ou da tarde?`,
      },
    ],
    source: 'fallback',
  };
}

export async function generateReviewReplyWithAI(input: {
  clinicName: string;
  patientName?: string;
  rating: number;
  comment: string;
}): Promise<{ reply: string; source: 'deepseek' | 'fallback' }> {
  const systemPrompt = `Você escreve respostas educadas, profissionais e otimizadas para Google Meu Negócio (SEO local natural) para clínicas de saúde no Brasil.
Mencione sutilmente o acolhimento e o compromisso com a saúde, sem expor dados clínicos do paciente (LGPD/CFM/CRO).
Responda APENAS JSON válido: {"reply": "..."}`;

  const userPrompt = `Clínica: ${input.clinicName}
Nota: ${input.rating}/5
Nome (opcional): ${input.patientName || 'Paciente'}
Comentário do paciente: "${input.comment || 'Atendimento excelente!'}"`;

  const ai = await callDeepSeekJson<{ reply?: string }>({
    systemPrompt,
    userPrompt,
    maxTokens: 260,
  });

  if (ai?.reply?.trim()) {
    return { reply: ai.reply.trim(), source: 'deepseek' };
  }

  if (input.rating >= 4) {
    return {
      reply: `Muito obrigado pela confiança e carinho com a ${input.clinicName}! Nossa equipe trabalha diariamente para oferecer um atendimento acolhedor, seguro e de excelência. Será sempre um prazer recebê-lo(a)!`,
      source: 'fallback',
    };
  }
  return {
    reply: `Agradecemos muito pelo seu retorno. Na ${input.clinicName} levamos cada experiência a sério e já estamos à disposição no nosso canal direto para entender o ocorrido e cuidar disso com atenção.`,
    source: 'fallback',
  };
}

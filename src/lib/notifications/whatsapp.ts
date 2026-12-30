import { onlyDigits, formatCentsBRL } from '../validators';

export function normalizeBrWhatsapp(rawPhone: string | null | undefined): string {
  const d = onlyDigits(rawPhone);
  if (!d) return '';
  if (d.startsWith('55') && d.length >= 12) return d;
  return `55${d}`;
}

export function buildWhatsappShareUrl(phone: string | null | undefined, message: string): string {
  const normalized = normalizeBrWhatsapp(phone ?? '');
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildProposalWhatsappDefault(input: {
  patientName: string;
  clinicName: string;
  title: string;
  finalCents: number;
  installmentsCount: number;
  installmentValueCents: number;
  publicUrl: string;
}): string {
  const firstName = input.patientName.trim().split(/\s+/)[0] || input.patientName;
  const paymentLine =
    input.installmentsCount > 1
      ? `Investimento: *${formatCentsBRL(input.finalCents)}* (ou até *${input.installmentsCount}x de ${formatCentsBRL(input.installmentValueCents)}*)`
      : `Investimento: *${formatCentsBRL(input.finalCents)}*`;

  return [
    `Olá, ${firstName}! 😊`,
    `Preparamos com carinho o resumo do seu plano *${input.title}* aqui na *${input.clinicName}*.`,
    ``,
    paymentLine,
    ``,
    `No link abaixo você vê cada etapa explicada de forma simples, os benefícios do cuidado e pode tirar dúvidas ou confirmar quando preferir:`,
    input.publicUrl,
  ].join('\n');
}

export function buildFollowupWhatsappDefault(input: {
  patientName: string;
  clinicName: string;
  title: string;
  stage: number; // 1 = D+2, 2 = D+5, 3 = D+15
  viewed: boolean;
  publicUrl: string;
}): string {
  const firstName = input.patientName.trim().split(/\s+/)[0] || input.patientName;
  if (input.stage <= 1) {
    return input.viewed
      ? `Oi, ${firstName}! Vi que você deu uma olhadinha no seu plano *${input.title}* da *${input.clinicName}*. Ficou alguma dúvida sobre as etapas ou condições de pagamento? Posso te ajudar por aqui mesmo 😊\n\n${input.publicUrl}`
      : `Olá, ${firstName}! Tudo bem? Passando só para saber se conseguiu abrir o resumo do seu plano *${input.title}* da *${input.clinicName}*. Qualquer dúvida estou à disposição:\n\n${input.publicUrl}`;
  }
  if (input.stage === 2) {
    return `Oi, ${firstName}! Aqui é da *${input.clinicName}*. Ainda estamos reservando um horário especial na nossa agenda para iniciarmos o seu plano *${input.title}*. Se precisar ajustar a forma de pagamento ou conversar com o profissional, me avise que organizamos para você!\n\n${input.publicUrl}`;
  }
  return `Olá, ${firstName}, tudo bem? Faz alguns dias desde que conversamos sobre o seu cuidado (*${input.title}*) aqui na *${input.clinicName}*. Como os horários deste mês estão preenchendo rápido, queria saber se faz sentido retomarmos ou se prefere deixar para outro momento. Sem pressão nenhuma!\n\n${input.publicUrl}`;
}

export function buildRecallWhatsappDefault(input: {
  patientName: string;
  clinicName: string;
  procedureName: string;
}): string {
  const firstName = input.patientName.trim().split(/\s+/)[0] || input.patientName;
  return [
    `Olá, ${firstName}! Tudo bem? 😊`,
    `Aqui é da equipe da *${input.clinicName}*. Já está no período ideal para a sua revisão/retorno de *${input.procedureName}*, garantindo a saúde e a manutenção dos seus resultados.`,
    ``,
    `Posso te mandar as opções de horários desta semana?`,
  ].join('\n');
}

export function buildReviewInviteWhatsappDefault(input: {
  patientName: string;
  clinicName: string;
  reviewUrl: string;
}): string {
  const firstName = input.patientName.trim().split(/\s+/)[0] || input.patientName;
  return [
    `Olá, ${firstName}! Muito obrigado por confiar na *${input.clinicName}* 💚`,
    `Sua opinião leva menos de 10 segundos e nos ajuda a cuidar cada vez melhor dos nossos pacientes.`,
    ``,
    `Como foi sua experiência?`,
    input.reviewUrl,
  ].join('\n');
}

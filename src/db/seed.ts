import { plans, platformSettings, procedures } from './schema';
import type { AppDatabase } from './index';
import { newId } from '@/lib/crypto';

export const SEED_PLANS = [
  {
    id: 'essencial',
    name: 'Essencial',
    description: 'Ideal para consultórios iniciando vendas consultivas com propostas interativas e IA.',
    priceCents: 14900,
    monthlyProposalLimit: 60,
    maxClinics: 1,
    maxProfessionals: 3,
    includesWhatsappBot: false,
    includesCopilot: false,
    includesGoogleReviews: false,
    sortOrder: 1,
    active: true,
  },
  {
    id: 'profissional',
    name: 'Profissional',
    description: 'Plano completo: propostas ilimitadas, Copiloto de Objeções, Avaliações Google e Robô WhatsApp.',
    priceCents: 24900,
    monthlyProposalLimit: 99999,
    maxClinics: 1,
    maxProfessionals: 10,
    includesWhatsappBot: true,
    includesCopilot: true,
    includesGoogleReviews: true,
    sortOrder: 2,
    active: true,
  },
  {
    id: 'multi',
    name: 'Clínica Multi',
    description: 'Para grupos, redes e clínicas com múltiplas unidades e equipe ampliada.',
    priceCents: 39900,
    monthlyProposalLimit: 99999,
    maxClinics: 10,
    maxProfessionals: 999,
    includesWhatsappBot: true,
    includesCopilot: true,
    includesGoogleReviews: true,
    sortOrder: 3,
    active: true,
  },
  {
    id: 'teste_admin',
    name: 'Plano Teste Admin',
    description: 'Plano interno de R$ 1,00 para validar checkout Pix e webhook do Mercado Pago.',
    priceCents: 100,
    monthlyProposalLimit: 99999,
    maxClinics: 10,
    maxProfessionals: 999,
    includesWhatsappBot: true,
    includesCopilot: true,
    includesGoogleReviews: true,
    sortOrder: 99,
    active: false,
  },
];

export async function runSeed(db: AppDatabase) {
  for (const plan of SEED_PLANS) {
    await db
      .insert(plans)
      .values(plan)
      .onConflictDoUpdate({
        target: plans.id,
        set: {
          name: plan.name,
          description: plan.description,
          priceCents: plan.priceCents,
          monthlyProposalLimit: plan.monthlyProposalLimit,
          maxClinics: plan.maxClinics,
          maxProfessionals: plan.maxProfessionals,
          includesWhatsappBot: plan.includesWhatsappBot,
          includesCopilot: plan.includesCopilot,
          includesGoogleReviews: plan.includesGoogleReviews,
          sortOrder: plan.sortOrder,
          active: plan.active,
        },
      });
  }

  await db
    .insert(platformSettings)
    .values({
      id: 'default',
      deepseekModel: 'deepseek-chat',
      aiEnabled: true,
      notifySenderName: 'ClínicaVende',
      whatsappConnected: false,
    })
    .onConflictDoNothing({ target: platformSettings.id });
}

interface StarterProcedure {
  segment: string;
  name: string;
  category: string;
  defaultPriceCents: number;
  recallDays: number;
  patientFriendlyDesc: string;
  riskOfDelay: string;
}

const ODONTO_STARTER: StarterProcedure[] = [
  {
    segment: 'odontologia',
    name: 'Implante Dentário + Coroa sobre Implante',
    category: 'Implantodontia',
    defaultPriceCents: 450000,
    recallDays: 180,
    patientFriendlyDesc: 'Reposição fixa e segura do dente ausente, devolvendo mastigação confortável e estética natural.',
    riskOfDelay: 'Com o tempo, a região sem raiz dentária pode sofrer perda óssea e inclinação dos dentes vizinhos, tornando o procedimento mais complexo.',
  },
  {
    segment: 'odontologia',
    name: 'Clareamento Dental Supervisionado',
    category: 'Estética Dental',
    defaultPriceCents: 95000,
    recallDays: 365,
    patientFriendlyDesc: 'Protocolo seguro acompanhado em consultório para iluminar o sorriso preservando o esmalte dentário.',
    riskOfDelay: 'Manchas externas e pigmentações tendem a se acumular progressivamente, podendo exigir mais sessões no futuro.',
  },
  {
    segment: 'odontologia',
    name: 'Profilaxia e Limpeza Completa',
    category: 'Prevenção',
    defaultPriceCents: 29000,
    recallDays: 180,
    patientFriendlyDesc: 'Remoção profissional de tártaro e placa bacteriana, além de avaliação preventiva de gengiva e cáries.',
    riskOfDelay: 'O acúmulo de tártaro favorece inflamação gengival, sensibilidade e evolução silenciosa de cáries.',
  },
  {
    segment: 'odontologia',
    name: 'Lentes de Contato / Facetas em Resina ou Porcelana',
    category: 'Estética Dental',
    defaultPriceCents: 180000,
    recallDays: 180,
    patientFriendlyDesc: 'Harmonização do formato, cor e proporção dos dentes respeitando a naturalidade do seu rosto.',
    riskOfDelay: 'Desgastes e microtrincas podem evoluir com o uso contínuo, exigindo restaurações mais amplas.',
  },
  {
    segment: 'odontologia',
    name: 'Alinhador Ortodôntico Transparente',
    category: 'Ortodontia',
    defaultPriceCents: 690000,
    recallDays: 180,
    patientFriendlyDesc: 'Correção discreta e planejada digitalmente do posicionamento dos dentes, com conforto no dia a dia.',
    riskOfDelay: 'Dentes desalinhados dificultam a higienização e podem gerar sobrecarga mastigatória ao longo dos anos.',
  },
];

const MEDICA_STARTER: StarterProcedure[] = [
  {
    segment: 'medica',
    name: 'Bioestimulador de Colágeno Facial',
    category: 'Dermatologia / Estética',
    defaultPriceCents: 280000,
    recallDays: 365,
    patientFriendlyDesc: 'Tratamento minimamente invasivo que estimula a produção natural de colágeno, favorecendo firmeza e viço progressivo.',
    riskOfDelay: 'A perda gradual de colágeno é natural com o tempo; iniciar preventivamente ajuda a manter a qualidade tecidual.',
  },
  {
    segment: 'medica',
    name: 'Aplicação de Toxina Botulínica',
    category: 'Dermatologia / Estética',
    defaultPriceCents: 145000,
    recallDays: 150,
    patientFriendlyDesc: 'Protocolo personalizado para suavizar linhas de expressão mantendo naturalidade e harmonia facial.',
    riskOfDelay: 'Linhas dinâmicas repetitivas tendem a se marcar mais profundamente quando não recebem cuidado periódico.',
  },
  {
    segment: 'medica',
    name: 'Protocolo Médico de Emagrecimento e Longevidade (90 dias)',
    category: 'Nutrologia / Endocrinologia',
    defaultPriceCents: 240000,
    recallDays: 90,
    patientFriendlyDesc: 'Acompanhamento médico estruturado com avaliação de exames, metas metabólicas e ajustes quinzenais.',
    riskOfDelay: 'Adiar o cuidado metabólico prolonga sintomas como fadiga e desequilíbrios hormonais ou nutricionais.',
  },
  {
    segment: 'medica',
    name: 'Laser / Luz Intensa Pulsada Facial',
    category: 'Dermatologia',
    defaultPriceCents: 120000,
    recallDays: 180,
    patientFriendlyDesc: 'Tecnologia direcionada para uniformizar o tom da pele, suavizar manchas e melhorar a textura.',
    riskOfDelay: 'Exposição solar acumulada pode acentuar manchas e sinais de fotoenvelhecimento.',
  },
  {
    segment: 'medica',
    name: 'Pacote de Sessões de Fisioterapia / Reabilitação (10 sessões)',
    category: 'Reabilitação',
    defaultPriceCents: 160000,
    recallDays: 90,
    patientFriendlyDesc: 'Plano individualizado focado em alívio de dor, mobilidade e fortalecimento muscular funcional.',
    riskOfDelay: 'Interromper ou adiar a reabilitação pode prolongar o desconforto e gerar compensações musculares.',
  },
];

export async function seedClinicStarterProcedures(
  db: AppDatabase,
  clinicId: string,
  segment: string
) {
  const list =
    segment === 'odontologia'
      ? ODONTO_STARTER
      : segment === 'medica' || segment === 'estetica'
      ? MEDICA_STARTER
      : [...ODONTO_STARTER.slice(0, 3), ...MEDICA_STARTER.slice(0, 3)];

  for (const item of list) {
    await db.insert(procedures).values({
      id: newId('prc'),
      clinicId,
      segment: item.segment,
      name: item.name,
      category: item.category,
      defaultPriceCents: item.defaultPriceCents,
      recallDays: item.recallDays,
      patientFriendlyDesc: item.patientFriendlyDesc,
      riskOfDelay: item.riskOfDelay,
      active: true,
    });
  }
}

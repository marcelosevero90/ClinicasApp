'use client';

import { useState } from 'react';
import { ProposalPublicView, type PublicProposalViewData } from '@/components/ProposalPublicView';

const ODONTO_DEMO: PublicProposalViewData = {
  title: 'Reabilitação com Implante + Clareamento',
  segment: 'odontologia',
  patientName: 'Maria Fernanda',
  aiSummary:
    'Maria, preparamos este plano com foco em devolver segurança ao mastigar e naturalidade ao seu sorriso. Combinamos a reposição fixa do dente ausente com um clareamento supervisionado para harmonizar a cor de forma confortável.',
  aiBenefits: [
    'Reposição fixa e confortável, devolvendo confiança para sorrir e mastigar.',
    'Cor natural e planejada em harmonia com seus dentes vizinhos.',
    'Acompanhamento próximo em cada etapa para máxima tranquilidade.',
  ],
  aiRiskOfDelay:
    'Quando um dente permanece ausente por muito tempo, a região pode sofrer reabsorção óssea e leve movimentação dos dentes vizinhos, o que tende a tornar o tratamento futuro mais complexo.',
  aiCareSteps: [
    {
      step: 'Etapa 1 — Planejamento e Exames',
      detail: 'Avaliação da tomografia e alinhamento de todos os detalhes e datas com calma.',
    },
    {
      step: 'Etapa 2 — Instalação do Implante e Clareamento',
      detail: 'Procedimento seguro com acompanhamento clínico e protocolo confortável.',
    },
    {
      step: 'Etapa 3 — Coroa Definitiva e Manutenção',
      detail: 'Finalização estética em porcelana e revisões preventivas a cada 6 meses.',
    },
  ],
  items: [
    {
      name: 'Implante Dentário + Coroa em Porcelana (Elemento 14)',
      quantity: 1,
      unitPriceCents: 450000,
      description: 'Reposição fixa com planejamento digital e acompanhamento.',
    },
    {
      name: 'Clareamento Dental Supervisionado',
      quantity: 1,
      unitPriceCents: 95000,
      description: 'Protocolo seguro para iluminar o sorriso preservando o esmalte.',
    },
  ],
  totalCents: 545000,
  discountCents: 45000,
  finalCents: 500000,
  installmentsCount: 10,
  installmentValueCents: 50000,
  paymentNotes: 'Condição válida por 15 dias. Aceitamos Pix, cartão de crédito em até 10x ou entrada + parcelas.',
  status: 'sent',
  professional: {
    name: 'Dra. Camila Oliveira',
    specialty: 'Implantodontia e Estética',
    councilNumber: 'CRO-SC 12.345',
  },
  clinic: {
    name: 'OdontoVida Clínica Integrada',
    segment: 'odontologia',
    councilReg: 'CRO-SC EPAO 9876',
    whatsapp: '5549998388190',
    address: 'Av. Brasil, 450 — Centro',
    city: 'Chapecó',
    uf: 'SC',
    brandColor: '#0f766e',
  },
};

const MEDICA_DEMO: PublicProposalViewData = {
  title: 'Protocolo Bioestimulador + Toxina Botulínica',
  segment: 'medica',
  patientName: 'Juliana Costa',
  aiSummary:
    'Juliana, este protocolo dermatológico foi pensado para cuidar da firmeza e da qualidade da sua pele de forma gradual e natural, respeitando suas características individuais.',
  aiBenefits: [
    'Estímulo progressivo de colágeno para pele mais firme e viçosa.',
    'Suavização delicada de linhas de expressão mantendo naturalidade.',
    'Acompanhamento médico completo antes e após cada sessão.',
  ],
  aiRiskOfDelay:
    'A redução gradual do colágeno é natural com o passar dos anos; cuidar de forma preventiva ajuda a preservar a qualidade tecidual com intervenções mais leves.',
  aiCareSteps: [
    {
      step: 'Etapa 1 — Consulta e Planejamento',
      detail: 'Avaliação facial detalhada e orientações de preparo domiciliar.',
    },
    {
      step: 'Etapa 2 — Sessões em Consultório',
      detail: 'Aplicação planejada com conforto e retorno programado.',
    },
    {
      step: 'Etapa 3 — Revisão e Manutenção',
      detail: 'Reavaliação clínica para acompanhar a evolução e programar cuidados semestrais.',
    },
  ],
  items: [
    {
      name: 'Bioestimulador de Colágeno Facial',
      quantity: 1,
      unitPriceCents: 280000,
      description: 'Sessão completa com acompanhamento médico.',
    },
    {
      name: 'Aplicação de Toxina Botulínica',
      quantity: 1,
      unitPriceCents: 145000,
      description: 'Inclui avaliação de retorno em 15 dias.',
    },
  ],
  totalCents: 425000,
  discountCents: 25000,
  finalCents: 400000,
  installmentsCount: 8,
  installmentValueCents: 50000,
  paymentNotes: 'Condições especiais para pagamento à vista no Pix ou parcelado em até 8x.',
  status: 'sent',
  professional: {
    name: 'Dr. Henrique Almeida',
    specialty: 'Dermatologia Clínica e Estética',
    councilNumber: 'CRM-SC 23.456',
  },
  clinic: {
    name: 'Instituto DermaSaúde',
    segment: 'medica',
    councilReg: 'CRM-SC PJ 4321',
    whatsapp: '5549998388190',
    address: 'Rua das Palmeiras, 120',
    city: 'Chapecó',
    uf: 'SC',
    brandColor: '#1d4ed8',
  },
};

export default function DemoPage() {
  const [tab, setTab] = useState<'odonto' | 'medica'>('odonto');

  return (
    <div>
      <div className="bg-white border-b border-[#e5e2d9] py-3 px-4">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setTab('odonto')}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold cursor-pointer transition ${
              tab === 'odonto'
                ? 'bg-[#0f766e] text-white'
                : 'bg-[#f7f6f2] text-[#4a5755] hover:bg-[#ebe8df]'
            }`}
          >
            Exemplo Odontologia
          </button>
          <button
            type="button"
            onClick={() => setTab('medica')}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold cursor-pointer transition ${
              tab === 'medica'
                ? 'bg-[#1d4ed8] text-white'
                : 'bg-[#f7f6f2] text-[#4a5755] hover:bg-[#ebe8df]'
            }`}
          >
            Exemplo Médica / Estética
          </button>
        </div>
      </div>
      <ProposalPublicView data={tab === 'odonto' ? ODONTO_DEMO : MEDICA_DEMO} isDemo />
    </div>
  );
}

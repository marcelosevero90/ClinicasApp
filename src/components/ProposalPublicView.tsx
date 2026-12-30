'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  CalendarClock,
  CreditCard,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { FmsBrandBadge } from './FmsBrandBadge';
import { formatCentsBRL } from '@/lib/validators';

export interface PublicProposalViewData {
  title: string;
  segment: string;
  aiSummary: string | null;
  aiBenefits: string[];
  aiRiskOfDelay: string | null;
  aiCareSteps: Array<{ step: string; detail: string }>;
  items: Array<{ name: string; quantity: number; unitPriceCents: number; description?: string }>;
  totalCents: number;
  discountCents: number;
  finalCents: number;
  installmentsCount: number;
  installmentValueCents: number;
  paymentNotes: string | null;
  status: string;
  patientName: string;
  professional: { name: string; specialty: string | null; councilNumber: string | null } | null;
  clinic: {
    name: string;
    segment: string;
    councilReg: string | null;
    whatsapp: string | null;
    address: string | null;
    city: string | null;
    uf: string | null;
    brandColor: string;
  } | null;
}

export function ProposalPublicView({
  data,
  publicToken,
  isDemo = false,
}: {
  data: PublicProposalViewData;
  publicToken?: string;
  isDemo?: boolean;
}) {
  const [approved, setApproved] = useState(data.status === 'approved');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [waUrl, setWaUrl] = useState<string | null>(null);

  const brand = data.clinic?.brandColor || '#0f766e';
  const firstName = data.patientName.trim().split(/\s+/)[0] || data.patientName;

  async function handleAction(action: 'approve' | 'question') {
    if (isDemo || !publicToken) {
      if (action === 'approve') setApproved(true);
      return;
    }
    setSending(true);
    try {
      const res = await fetch(`/api/public/proposals/${publicToken}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note }),
      });
      const json = await res.json();
      if (json.ok) {
        if (action === 'approve') setApproved(true);
        if (json.whatsappShareUrl) {
          setWaUrl(json.whatsappShareUrl);
          window.open(json.whatsappShareUrl, '_blank', 'noopener,noreferrer');
        }
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f6f2] pb-16">
      {isDemo && (
        <div className="bg-[#152221] text-white px-4 py-2.5 text-center text-xs sm:text-sm">
          <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="w-4 h-4 text-[#5eead4]" />
              Modo demonstração — é assim que seu paciente recebe o plano no WhatsApp
            </span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[#5eead4] hover:underline font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Conhecer o ClínicaVende
            </Link>
          </div>
        </div>
      )}

      <div
        className="text-white py-10 px-4"
        style={{
          background: `linear-gradient(135deg, ${brand} 0%, #134e4a 100%)`,
        }}
      >
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-white/80 font-semibold">
                Plano de Cuidado Personalizado
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
                {data.clinic?.name ?? 'Clínica'}
              </h1>
              {(data.clinic?.councilReg || data.clinic?.city) && (
                <p className="text-xs text-white/80 mt-1">
                  {[data.clinic?.councilReg, [data.clinic?.city, data.clinic?.uf].filter(Boolean).join(' - ')]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              )}
            </div>
            {approved && (
              <span className="inline-flex items-center gap-1.5 bg-white text-emerald-800 font-bold text-xs px-3.5 py-2 rounded-full shadow-sm">
                <CheckCircle2 className="w-4 h-4" /> Plano aprovado
              </span>
            )}
          </div>

          <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-5 mt-4">
            <p className="text-sm text-white/90">Preparado especialmente para</p>
            <p className="text-xl font-bold">{firstName}</p>
            <p className="text-lg font-semibold text-[#99f6e4] mt-1">{data.title}</p>
            {data.professional && (
              <p className="text-xs text-white/85 mt-2">
                Responsável: {data.professional.name}
                {data.professional.specialty ? ` — ${data.professional.specialty}` : ''}
                {data.professional.councilNumber ? ` (${data.professional.councilNumber})` : ''}
              </p>
            )}
          </div>
        </div>
      </div>

      <main className="max-w-3xl mx-auto px-4 -mt-5 space-y-5">
        {data.aiSummary && (
          <section className="card p-6 space-y-2">
            <h2 className="text-lg font-bold text-[#152221]">Entenda o seu plano</h2>
            <p className="text-[#344341] leading-relaxed text-[15px]">{data.aiSummary}</p>
          </section>
        )}

        {data.aiBenefits.length > 0 && (
          <section className="card p-6 space-y-3">
            <h2 className="text-lg font-bold text-[#152221] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#0f766e]" /> Principais benefícios do cuidado
            </h2>
            <ul className="space-y-2.5">
              {data.aiBenefits.map((b, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-[#2c3c3a]">
                  <CheckCircle2 className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.aiCareSteps.length > 0 && (
          <section className="card p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#152221] flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-[#0f766e]" /> Como funcionam as etapas
            </h2>
            <div className="space-y-3">
              {data.aiCareSteps.map((s, idx) => (
                <div
                  key={idx}
                  className="flex gap-3 p-3.5 rounded-xl bg-[#f7f6f2] border border-[#eae7de]"
                >
                  <span
                    className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: brand }}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-sm text-[#152221]">{s.step}</p>
                    <p className="text-xs sm:text-sm text-[#5d6a68] mt-0.5">{s.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {data.aiRiskOfDelay && (
          <section className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-sm text-amber-900">Por que não deixar para depois?</h3>
              <p className="text-sm text-amber-900/85 mt-1 leading-relaxed">{data.aiRiskOfDelay}</p>
            </div>
          </section>
        )}

        <section className="card p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#152221] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#0f766e]" /> Resumo do investimento
          </h2>

          <div className="divide-y divide-[#efede7]">
            {data.items.map((item, idx) => (
              <div key={idx} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm text-[#152221]">
                    {item.quantity > 1 ? `${item.quantity}x ` : ''}
                    {item.name}
                  </p>
                  {item.description && (
                    <p className="text-xs text-[#5d6a68] mt-0.5">{item.description}</p>
                  )}
                </div>
                <p className="font-semibold text-sm text-[#152221] shrink-0">
                  {formatCentsBRL(item.quantity * item.unitPriceCents)}
                </p>
              </div>
            ))}
          </div>

          <div className="border-t border-[#e5e2d9] pt-4 space-y-1.5">
            {data.discountCents > 0 && (
              <>
                <div className="flex justify-between text-sm text-[#5d6a68]">
                  <span>Subtotal</span>
                  <span>{formatCentsBRL(data.totalCents)}</span>
                </div>
                <div className="flex justify-between text-sm text-emerald-700 font-medium">
                  <span>Condição especial</span>
                  <span>- {formatCentsBRL(data.discountCents)}</span>
                </div>
              </>
            )}
            <div className="flex items-baseline justify-between pt-2">
              <span className="font-bold text-[#152221]">Valor total</span>
              <span className="text-2xl font-extrabold" style={{ color: brand }}>
                {formatCentsBRL(data.finalCents)}
              </span>
            </div>
            {data.installmentsCount > 1 && (
              <p className="text-right text-sm text-[#5d6a68]">
                ou em até <strong className="text-[#152221]">{data.installmentsCount}x de {formatCentsBRL(data.installmentValueCents)}</strong>
              </p>
            )}
            {data.paymentNotes && (
              <p className="text-xs text-[#5d6a68] pt-2">{data.paymentNotes}</p>
            )}
          </div>
        </section>

        <section className="card p-6 space-y-4">
          {approved ? (
            <div className="text-center space-y-3 py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-[#152221]">Plano aprovado com sucesso!</h3>
              <p className="text-sm text-[#5d6a68] max-w-md mx-auto">
                A equipe da <strong>{data.clinic?.name}</strong> já foi notificada para confirmar o melhor horário para você.
              </p>
              {waUrl && (
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-whatsapp">
                  <MessageCircle className="w-4 h-4" /> Confirmar horário no WhatsApp
                </a>
              )}
              {isDemo && (
                <Link href="/cadastro" className="btn-primary text-sm">
                  Quero enviar propostas assim na minha clínica
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-[#152221]">Pronto para dar o próximo passo?</h3>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Quer deixar alguma observação, preferência de horário ou dúvida? (opcional)"
                className="input text-sm"
              />
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => handleAction('approve')}
                  className="btn-primary flex-1 py-3 text-sm"
                  style={{ backgroundColor: brand }}
                >
                  <CheckCircle2 className="w-4 h-4" /> Quero aprovar e agendar
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => handleAction('question')}
                  className="btn-whatsapp sm:flex-none py-3 text-sm"
                >
                  <MessageCircle className="w-4 h-4" /> Tirar dúvida no WhatsApp
                </button>
              </div>
            </div>
          )}
        </section>

        <div className="text-center space-y-2 pt-2">
          <p className="text-[11px] text-[#6e7b78] max-w-xl mx-auto inline-flex items-start gap-1.5 text-left sm:text-center">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#0f766e]" />
            <span>
              Este resumo tem caráter informativo e não substitui a avaliação clínica presencial. Os resultados podem variar conforme características individuais de cada paciente.
            </span>
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <BrandLogo size="sm" />
            <FmsBrandBadge variant="compact" />
          </div>
        </div>
      </main>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Copy,
  Check,
  Loader2,
  QrCode,
  ExternalLink,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { formatCentsBRL } from '@/lib/validators';

export interface PlanItem {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  monthlyProposalLimit: number;
  maxClinics: number;
  maxProfessionals: number;
  includesWhatsappBot: boolean;
  includesCopilot: boolean;
  includesGoogleReviews: boolean;
  active: boolean;
}

interface PixState {
  subscriptionId: string;
  planName: string;
  amountCents: number;
  qrCode: string | null;
  qrCodeBase64: string | null;
  ticketUrl: string | null;
}

export function PricingPlansSection({
  plans,
  isAuthenticated,
  currentPlanId,
}: {
  plans: PlanItem[];
  isAuthenticated: boolean;
  currentPlanId?: string | null;
}) {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pix, setPix] = useState<PixState | null>(null);
  const [copied, setCopied] = useState(false);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (!pix || paid) return;
    const timer = setInterval(async () => {
      const res = await fetch(
        `/api/billing/pix-status?subscriptionId=${encodeURIComponent(pix.subscriptionId)}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data.paid) {
        setPaid(true);
        setTimeout(() => {
          window.location.href = '/app?pagamento=aprovado';
        }, 1200);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [pix, paid]);

  async function startCheckout(planId: string, billingMode: 'pix' | 'checkout_pro') {
    if (!isAuthenticated) {
      window.location.href = `/cadastro?plano=${planId}`;
      return;
    }
    setError(null);
    setLoadingPlan(`${planId}:${billingMode}`);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, billingMode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao iniciar pagamento.');
        return;
      }
      if (data.provider === 'sandbox') {
        window.location.href = '/app?sandbox=1';
        return;
      }
      if (billingMode === 'pix' && data.qrCode) {
        setPix({
          subscriptionId: data.subscriptionId,
          planName: data.planName,
          amountCents: data.amountCents,
          qrCode: data.qrCode,
          qrCodeBase64: data.qrCodeBase64,
          ticketUrl: data.ticketUrl,
        });
      } else if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      }
    } catch {
      setError('Falha de conexão com o Mercado Pago.');
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {pix && (
        <div className="card p-6 border-2 border-[#0f766e] bg-[#f3faf9]">
          <div className="flex flex-col md:flex-row gap-6 items-center">
            {pix.qrCodeBase64 ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:image/png;base64,${pix.qrCodeBase64}`}
                alt="QR Code Pix"
                className="w-44 h-44 rounded-xl border border-[#e5e2d9] bg-white p-2"
              />
            ) : (
              <div className="w-44 h-44 rounded-xl border border-[#e5e2d9] bg-white flex items-center justify-center">
                <QrCode className="w-14 h-14 text-[#0f766e]" />
              </div>
            )}
            <div className="flex-1 space-y-3 text-center md:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#0f766e]">
                <ShieldCheck className="w-4 h-4" /> Pix Seguro via Mercado Pago
              </div>
              <h3 className="text-xl font-bold text-[#152221]">
                {paid ? 'Pagamento confirmado!' : `Plano ${pix.planName} — ${formatCentsBRL(pix.amountCents)}`}
              </h3>
              <p className="text-sm text-[#5d6a68]">
                {paid
                  ? 'Sua assinatura foi ativada automaticamente. Redirecionando para o painel...'
                  : 'Escaneie o QR Code no app do seu banco ou copie o código Pix abaixo. A liberação é automática em poucos segundos.'}
              </p>
              {pix.qrCode && !paid && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    className="btn-primary text-sm"
                    onClick={() => {
                      navigator.clipboard.writeText(pix.qrCode!);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Código copiado!' : 'Copiar Pix Copia e Cola'}
                  </button>
                  {pix.ticketUrl && (
                    <a
                      href={pix.ticketUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary text-sm"
                    >
                      Abrir no Mercado Pago <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              )}
              <div className="flex items-center justify-center md:justify-start gap-2 text-xs text-[#5d6a68]">
                {!paid && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0f766e]" />}
                {paid ? 'Acesso liberado!' : 'Aguardando confirmação automática...'}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isPopular = plan.id === 'profissional';
          const isCurrent = currentPlanId === plan.id;
          const features = [
            plan.monthlyProposalLimit >= 9999
              ? 'Propostas interativas ilimitadas'
              : `Até ${plan.monthlyProposalLimit} propostas/mês`,
            'IA que transforma ditado em plano claro',
            'Rastreamento de aberturas + alerta visual',
            `Até ${plan.maxClinics} clínica(s) e ${plan.maxProfessionals >= 999 ? 'profissionais ilimitados' : `${plan.maxProfessionals} profissionais`}`,
            plan.includesCopilot ? 'Copiloto de Objeções para recepção' : null,
            plan.includesGoogleReviews ? 'Motor de Avaliações Google + Indicações' : null,
            plan.includesWhatsappBot ? 'Automação de Follow-up no Robô WhatsApp' : null,
          ].filter(Boolean) as string[];

          return (
            <div
              key={plan.id}
              className={`card p-6 flex flex-col relative ${
                isPopular ? 'border-2 border-[#0f766e] shadow-md' : ''
              }`}
            >
              {isPopular && (
                <span className="absolute -top-3 left-6 inline-flex items-center gap-1 bg-[#0f766e] text-white text-xs font-semibold px-3 py-1 rounded-full">
                  <Sparkles className="w-3 h-3" /> Mais escolhido
                </span>
              )}
              <div className="mb-4">
                <h3 className="text-xl font-bold text-[#152221]">{plan.name}</h3>
                <p className="text-sm text-[#5d6a68] mt-1 min-h-[40px]">{plan.description}</p>
              </div>
              <div className="mb-6">
                <span className="text-3xl font-extrabold text-[#152221]">
                  {formatCentsBRL(plan.priceCents)}
                </span>
                <span className="text-sm text-[#5d6a68]"> / mês</span>
              </div>
              <ul className="space-y-2.5 text-sm text-[#2c3c3a] mb-6 flex-1">
                {features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <div className="space-y-2">
                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      disabled={loadingPlan !== null}
                      onClick={() => startCheckout(plan.id, 'pix')}
                      className={isPopular ? 'btn-primary w-full text-sm' : 'btn-secondary w-full text-sm'}
                    >
                      {loadingPlan === `${plan.id}:pix` ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                      {isCurrent ? 'Renovar via Pix' : 'Assinar com Pix'}
                    </button>
                    <button
                      type="button"
                      disabled={loadingPlan !== null}
                      onClick={() => startCheckout(plan.id, 'checkout_pro')}
                      className="w-full text-xs text-[#5d6a68] hover:text-[#0f766e] py-1.5 font-medium cursor-pointer"
                    >
                      {loadingPlan === `${plan.id}:checkout_pro`
                        ? 'Abrindo Mercado Pago...'
                        : 'Ou pagar com Cartão / Boleto'}
                    </button>
                  </>
                ) : (
                  <Link
                    href={`/cadastro?plano=${plan.id}`}
                    className={isPopular ? 'btn-primary w-full text-sm' : 'btn-secondary w-full text-sm'}
                  >
                    Testar 14 dias grátis
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

import Link from 'next/link';
import { asc } from 'drizzle-orm';
import {
  Sparkles,
  Mic,
  Eye,
  MessageCircle,
  Star,
  Bot,
  ShieldCheck,
  ArrowRight,
  Stethoscope,
  Smile,
  TrendingUp,
} from 'lucide-react';
import { getDb } from '@/db';
import { plans } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { BrandLogo } from '@/components/BrandLogo';
import { FmsBrandBadge } from '@/components/FmsBrandBadge';
import { FmsEcosystemPromo } from '@/components/FmsEcosystemPromo';
import { PricingPlansSection } from '@/components/PricingPlansSection';
import { SUPPORT_WHATSAPP_URL } from '@/lib/support';

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const [db, ctx] = await Promise.all([getDb(), getAuthContext().catch(() => null)]);
  const allPlans = await db.select().from(plans).orderBy(asc(plans.sortOrder));
  const publicPlans = allPlans.filter((p) => p.active);

  return (
    <div className="min-h-screen bg-[#f7f6f2]">
      <header className="sticky top-0 z-30 bg-[#f7f6f2]/90 backdrop-blur border-b border-[#e5e2d9]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/">
            <BrandLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4a5755]">
            <a href="#como-funciona" className="hover:text-[#0f766e]">Como funciona</a>
            <a href="#recursos" className="hover:text-[#0f766e]">Recursos</a>
            <a href="#planos" className="hover:text-[#0f766e]">Planos</a>
            <a href="#ecossistema" className="hover:text-[#0f766e]">Mais sistemas</a>
            <Link href="/demo" className="hover:text-[#0f766e]">Ver demonstração</Link>
          </nav>
          <div className="flex items-center gap-2">
            {ctx ? (
              <Link href="/app" className="btn-primary text-sm py-2 px-4">
                Abrir painel
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-secondary text-sm py-2 px-3.5">
                  Entrar
                </Link>
                <Link href="/cadastro" className="btn-primary text-sm py-2 px-4">
                  Testar grátis
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-4 pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <span className="inline-flex items-center gap-2 bg-[#e6f4f2] text-[#0f766e] border border-[#bfe2dc] rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold">
              <Sparkles className="w-4 h-4" /> Feito para clínicas odontológicas, médicas e de estética
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#152221] leading-tight">
              Transforme cada avaliação em <span className="text-[#0f766e]">tratamento fechado</span> — sem trocar seu sistema atual
            </h1>
            <p className="text-base sm:text-lg text-[#51605e] leading-relaxed">
              Dite o plano em 30 segundos, deixe a IA montar uma proposta linda para o paciente, acompanhe quem abriu o link e recupere orçamentos parados pelo WhatsApp automaticamente.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link href="/cadastro" className="btn-primary text-base px-6 py-3 w-full sm:w-auto">
                Começar 14 dias grátis <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/demo" className="btn-secondary text-base px-6 py-3 w-full sm:w-auto">
                Ver proposta de exemplo
              </Link>
            </div>
            <p className="text-xs text-[#6a7674]">
              Sem cartão de crédito no teste • 1 único tratamento fechado paga a assinatura do ano inteiro
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14">
            <div className="card p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#e6f4f2] text-[#0f766e] flex items-center justify-center shrink-0">
                <Smile className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#152221]">Odontologia</h3>
                <p className="text-sm text-[#5d6a68] mt-1">
                  Implantes, lentes, clareamento, alinhadores e retorno preventivo de 6 meses.
                </p>
              </div>
            </div>
            <div className="card p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#e6f4f2] text-[#0f766e] flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#152221]">Clínicas Médicas</h3>
                <p className="text-sm text-[#5d6a68] mt-1">
                  Dermatologia, nutrologia, cirurgia plástica, oftalmologia e protocolos particulares.
                </p>
              </div>
            </div>
            <div className="card p-5 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#e6f4f2] text-[#0f766e] flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#152221]">Estética & Harmonização</h3>
                <p className="text-sm text-[#5d6a68] mt-1">
                  Bioestimuladores, toxina botulínica, pacotes de sessões e renovação periódica.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="bg-white border-y border-[#e5e2d9] py-16">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-3xl font-extrabold text-[#152221]">Como o ClínicaVende gera receita</h2>
              <p className="text-[#5d6a68] mt-2">Três passos simples que funcionam ao lado da agenda que você já usa.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '1',
                  title: 'Dite ou selecione os itens',
                  desc: 'Após a avaliação, fale pelo microfone ou marque os procedimentos. A IA escreve um plano claro em linguagem simples e ética (CRO/CFM).',
                  icon: Mic,
                },
                {
                  step: '2',
                  title: 'Envie o link e acompanhe',
                  desc: 'O paciente abre uma página elegante no celular. Você vê quantas vezes ele visualizou e sabe exatamente a hora de falar com ele.',
                  icon: Eye,
                },
                {
                  step: '3',
                  title: 'Recupere orçamentos e retornos',
                  desc: 'Follow-ups em D+2, D+5 e D+15 e lembretes de retorno de 6 meses com 1 clique no WhatsApp — ou automáticos pelo Robô WhatsApp.',
                  icon: MessageCircle,
                },
              ].map((it) => {
                const Icon = it.icon;
                return (
                  <div key={it.step} className="rounded-2xl bg-[#f7f6f2] border border-[#e5e2d9] p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="w-10 h-10 rounded-xl bg-[#0f766e] text-white flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-3xl font-black text-[#d8d4c8]">0{it.step}</span>
                    </div>
                    <h3 className="text-lg font-bold text-[#152221]">{it.title}</h3>
                    <p className="text-sm text-[#5d6a68] leading-relaxed">{it.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="recursos" className="max-w-6xl mx-auto px-4 py-16">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-[#152221]">Tudo para parar de perder pacientes no “vou pensar”</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Sparkles, title: 'Propostas Interativas com IA', desc: 'Resumo acolhedor, benefícios, etapas do cuidado e alerta de risco de adiar — prontos em segundos.' },
              { icon: Mic, title: 'Ditado por Voz Integrado', desc: 'Fale naturalmente no celular ou computador e o sistema preenche o plano para você.' },
              { icon: MessageCircle, title: 'Copiloto de Objeções (CRC)', desc: 'A recepção cola "tá caro" ou "só queria o preço" e recebe 3 respostas persuasivas prontas.' },
              { icon: Bot, title: 'Robô WhatsApp Opcional', desc: 'Fila automática de follow-up, retorno de 6 meses e convites de avaliação sem pagar caro por API.' },
              { icon: Star, title: 'Avaliações Google + Indicações', desc: 'Notas 4–5 vão direto para o Google Maps com sugestão de texto; notas 1–3 ficam num canal privado.' },
              { icon: ShieldCheck, title: 'LGPD & Ética Profissional', desc: 'Dados isolados por clínica, linguagem ética sem promessa de resultado e exportação LGPD em 1 clique.' },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card p-5 space-y-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#e6f4f2] text-[#0f766e] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-[#152221]">{feat.title}</h3>
                  <p className="text-sm text-[#5d6a68]">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="planos" className="max-w-6xl mx-auto px-4 py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-extrabold text-[#152221]">Planos simples e transparentes</h2>
            <p className="text-[#5d6a68] mt-2">
              14 dias grátis para testar com seus pacientes reais. Depois, ative via Pix ou cartão pelo Mercado Pago.
            </p>
          </div>
          <PricingPlansSection
            plans={publicPlans}
            isAuthenticated={Boolean(ctx)}
            currentPlanId={ctx?.subscription?.planId ?? null}
          />
        </section>

        <FmsEcosystemPromo variant="landing" />
      </main>

      <footer className="border-t border-[#e5e2d9] bg-white py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <BrandLogo size="sm" />
            <p className="text-xs text-[#5d6a68]">
              clinicavende.fmssistemas.com.br •{' '}
              <Link href="/privacidade" className="hover:underline">Privacidade e LGPD</Link> •{' '}
              <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="hover:underline">
                Suporte WhatsApp
              </a>
            </p>
          </div>
          <FmsBrandBadge variant="footer" />
        </div>
      </footer>
    </div>
  );
}

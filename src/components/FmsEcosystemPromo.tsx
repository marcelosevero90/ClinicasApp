import {
  Receipt,
  Rocket,
  ExternalLink,
  CheckCircle2,
  Sparkles,
  MessageCircle,
  ArrowUpRight,
} from 'lucide-react';

export const SELO_NFS_URL = 'https://selonfs.fmssistemas.com.br/';
export const IMPULSO_VENDAS_URL = 'https://impulsovendas.fmssistemas.com.br/';
export const COMBO_WHATSAPP_URL =
  'https://wa.me/5549998388190?text=Ol%C3%A1!%20Vi%20no%20Cl%C3%ADnicaVende%20e%20quero%20conhecer%20a%20condi%C3%A7%C3%A3o%20especial%20para%20usar%20junto%20com%20o%20Selo%20NFS%20e%20o%20ImpulsoVendas.';

const SOLUTIONS = [
  {
    name: 'Selo NFS',
    badge: 'Fiscal sem burocracia',
    url: SELO_NFS_URL,
    icon: Receipt,
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-700',
    accentBorder: 'border-emerald-200',
    headline: 'Feche o plano aqui e emita a NFS-e em segundos pelo celular',
    description:
      'Emissão expressa de Nota Fiscal de Serviço Nacional (NFS-e) com envio automático de PDF, XML e Pix no WhatsApp do paciente — e portal pronto para o seu contador.',
    bullets: [
      'Aprovou a proposta? Emita a nota fiscal na mesma hora',
      'XML organizado na nuvem com acesso direto para a contabilidade',
      'Link público da nota com QR Code Pix no WhatsApp',
    ],
    cta: 'Conhecer o Selo NFS',
  },
  {
    name: 'ImpulsoVendas',
    badge: 'Mais clientes e parcerias',
    url: IMPULSO_VENDAS_URL,
    icon: Rocket,
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-700',
    accentBorder: 'border-sky-200',
    headline: 'Prospecte empresas reais e atraia novos clientes toda semana',
    description:
      'Aplicativo Windows para encontrar empresas da sua região e disparar campanhas personalizadas com imagem no WhatsApp e E-mail — ideal para parcerias corporativas e convênios.',
    bullets: [
      'Busca empresas reais para parcerias, convênios e ações B2B',
      'Disparo personalizado com imagem no WhatsApp e E-mail',
      'Teste grátis de 7 dias direto no seu computador',
    ],
    cta: 'Conhecer o ImpulsoVendas',
  },
];

export function FmsEcosystemPromo({
  variant = 'landing',
}: {
  variant?: 'landing' | 'dashboard' | 'sidebar';
}) {
  if (variant === 'sidebar') {
    return (
      <div className="rounded-xl bg-[#f3faf9] border border-[#cde5e0] p-2.5 space-y-1.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#0f766e] flex items-center gap-1">
          <Sparkles className="w-3 h-3" /> Potencialize sua empresa
        </p>
        <a
          href={SELO_NFS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-[#e5e2d9] hover:border-[#0f766e] transition group"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Receipt className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="truncate">
              <span className="block text-[11px] font-bold text-[#152221] leading-tight">
                Selo NFS
              </span>
              <span className="block text-[10px] text-[#5d6a68] leading-tight truncate">
                NFS-e em segundos
              </span>
            </span>
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#5d6a68] group-hover:text-[#0f766e] shrink-0" />
        </a>
        <a
          href={IMPULSO_VENDAS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-[#e5e2d9] hover:border-sky-500 transition group"
        >
          <span className="flex items-center gap-1.5 min-w-0">
            <Rocket className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span className="truncate">
              <span className="block text-[11px] font-bold text-[#152221] leading-tight">
                ImpulsoVendas
              </span>
              <span className="block text-[10px] text-[#5d6a68] leading-tight truncate">
                Prospecte no WhatsApp
              </span>
            </span>
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#5d6a68] group-hover:text-sky-700 shrink-0" />
        </a>
      </div>
    );
  }

  if (variant === 'dashboard') {
    return (
      <section className="card p-5 sm:p-6 bg-gradient-to-br from-[#f3faf9] via-white to-[#f0f7ff] border-[#cde5e0] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0f766e]">
              <Sparkles className="w-3.5 h-3.5" /> Evolua com o ecossistema FMS Sistemas
            </span>
            <h2 className="text-lg font-extrabold text-[#152221] mt-0.5">
              Complete a operação da sua clínica contratando junto
            </h2>
            <p className="text-xs sm:text-sm text-[#5d6a68]">
              Mais vendas entrando, propostas fechando e nota fiscal emitida em segundos — tudo da mesma equipe.
            </p>
          </div>
          <a
            href={COMBO_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp text-xs py-2 px-3.5 shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Pedir combo especial
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SOLUTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.name}
                className="rounded-xl bg-white border border-[#e5e2d9] p-4 flex flex-col justify-between gap-3 hover:border-[#0f766e] transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-9 h-9 rounded-lg ${item.accentBg} ${item.accentText} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="font-bold text-sm text-[#152221] leading-tight">{item.name}</p>
                        <span className={`text-[11px] font-semibold ${item.accentText}`}>
                          {item.badge}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#4a5755] leading-relaxed">{item.description}</p>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f766e] hover:underline"
                >
                  {item.cta} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section id="ecossistema" className="max-w-6xl mx-auto px-4 py-16">
      <div className="rounded-3xl bg-gradient-to-br from-[#152221] via-[#103835] to-[#0f4c5c] text-white p-6 sm:p-10 lg:p-12 shadow-lg space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 text-[#99f6e4] rounded-full px-3.5 py-1 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Ecossistema FMS Sistemas • Mais resultado contratando junto
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight leading-tight">
              Quer ir além nas vendas e na gestão da sua clínica ou empresa?
            </h2>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              Combine o <strong>ClínicaVende</strong> com nossas outras soluções para atrair mais clientes, fechar avaliações e emitir notas fiscais em segundos — com suporte único e condição especial no combo.
            </p>
          </div>
          <a
            href={COMBO_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp text-sm px-5 py-3 shrink-0 w-full sm:w-auto"
          >
            <MessageCircle className="w-4 h-4" /> Quero condição especial no combo
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SOLUTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.name}
                className="rounded-2xl bg-white text-[#152221] p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-sm"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-11 h-11 rounded-xl ${item.accentBg} ${item.accentText} border ${item.accentBorder} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <div>
                        <h3 className="text-xl font-extrabold text-[#152221] leading-tight">
                          {item.name}
                        </h3>
                        <span className={`text-xs font-semibold ${item.accentText}`}>
                          {item.badge}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="font-bold text-[#152221] text-base leading-snug">{item.headline}</p>
                  <p className="text-sm text-[#51605e] leading-relaxed">{item.description}</p>
                  <ul className="space-y-2 text-sm text-[#2c3c3a]">
                    {item.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#0f766e] shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary text-sm w-full sm:w-auto self-start"
                >
                  {item.cta} <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

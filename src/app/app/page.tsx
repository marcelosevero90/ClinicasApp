import Link from 'next/link';
import { eq, desc } from 'drizzle-orm';
import {
  TrendingUp,
  Clock,
  CheckCircle2,
  Eye,
  Plus,
  MessageCircle,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { getDb } from '@/db';
import { proposals, patients } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { formatCentsBRL, formatDateTimeBR, proposalStatusMeta } from '@/lib/validators';
import { buildFollowupWhatsappDefault, buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';
import { FmsEcosystemPromo } from '@/components/FmsEcosystemPromo';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) return null;

  const db = await getDb();
  const [allProposals, allPatients] = await Promise.all([
    db
      .select()
      .from(proposals)
      .where(eq(proposals.clinicId, ctx.activeClinic.id))
      .orderBy(desc(proposals.updatedAt)),
    db.select().from(patients).where(eq(patients.clinicId, ctx.activeClinic.id)),
  ]);

  const patMap = new Map(allPatients.map((p) => [p.id, p]));
  const openProps = allProposals.filter((p) => ['draft', 'sent', 'viewed'].includes(p.status));
  const approvedProps = allProposals.filter((p) => p.status === 'approved');
  const openValueCents = openProps.reduce((s, p) => s + p.finalCents, 0);
  const approvedValueCents = approvedProps.reduce((s, p) => s + p.finalCents, 0);
  const conversionRate =
    allProposals.length > 0
      ? Math.round((approvedProps.length / allProposals.length) * 100)
      : 0;

  const nowMs = Date.now();
  const recallDueCount = allPatients.filter(
    (p) => p.recallDueAt && new Date(p.recallDueAt).getTime() <= nowMs + 7 * 86400000
  ).length;

  const hotProps = [...openProps]
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 5);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, '') || 'http://localhost:3020';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#152221]">
            Dinheiro na mesa — {ctx.activeClinic.name}
          </h1>
          <p className="text-sm text-[#5d6a68] mt-0.5">
            Acompanhe seus orçamentos abertos, visualizações recentes e retornos prontos para abordar.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/app/recuperacao" className="btn-secondary text-sm">
            <RefreshCw className="w-4 h-4" /> Recuperação ({openProps.length + recallDueCount})
          </Link>
          <Link href="/app/propostas/nova" className="btn-primary text-sm">
            <Plus className="w-4 h-4" /> Nova proposta
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6a68] inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" /> Em aberto
          </p>
          <p className="text-2xl font-extrabold text-[#152221]">{formatCentsBRL(openValueCents)}</p>
          <p className="text-xs text-[#5d6a68]">{openProps.length} proposta(s) aguardando</p>
        </div>

        <div className="card p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6a68] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Aprovadas
          </p>
          <p className="text-2xl font-extrabold text-emerald-700">
            {formatCentsBRL(approvedValueCents)}
          </p>
          <p className="text-xs text-[#5d6a68]">{approvedProps.length} tratamento(s) fechado(s)</p>
        </div>

        <div className="card p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6a68] inline-flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-[#0f766e]" /> Conversão
          </p>
          <p className="text-2xl font-extrabold text-[#152221]">{conversionRate}%</p>
          <p className="text-xs text-[#5d6a68]">de {allProposals.length} enviada(s)</p>
        </div>

        <div className="card p-5 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6a68] inline-flex items-center gap-1.5">
            <RefreshCw className="w-4 h-4 text-sky-600" /> Retornos (Recall)
          </p>
          <p className="text-2xl font-extrabold text-[#152221]">{recallDueCount}</p>
          <p className="text-xs text-[#5d6a68]">paciente(s) no período ideal</p>
        </div>
      </div>

      {allProposals.length === 0 ? (
        <div className="card p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#e6f4f2] text-[#0f766e] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#152221]">Crie sua primeira proposta interativa com IA</h2>
            <p className="text-sm text-[#5d6a68] max-w-md mx-auto">
              Em menos de 1 minuto você transforma uma avaliação em uma página profissional pronta para mandar no WhatsApp do paciente.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/app/propostas/nova" className="btn-primary text-sm">
              <Plus className="w-4 h-4" /> Criar proposta agora
            </Link>
            <Link href="/demo" target="_blank" className="btn-secondary text-sm">
              Ver exemplo pronto
            </Link>
          </div>
        </div>
      ) : (
        <div className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#152221]">Propostas prioritárias para acompanhar</h2>
            <Link href="/app/propostas" className="text-sm font-semibold text-[#0f766e] hover:underline">
              Ver todas
            </Link>
          </div>

          <div className="divide-y divide-[#efede7]">
            {hotProps.map((p) => {
              const pat = patMap.get(p.patientId);
              const meta = proposalStatusMeta(p.status);
              const waMsg = buildFollowupWhatsappDefault({
                patientName: pat?.name ?? 'Paciente',
                clinicName: ctx.activeClinic.name,
                title: p.title,
                stage: Math.max(1, p.followupStage + 1),
                viewed: p.viewCount > 0,
                publicUrl: `${baseUrl}/p/${p.publicToken}`,
              });
              const waUrl = buildWhatsappShareUrl(pat?.whatsapp, waMsg);
              return (
                <div
                  key={p.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-[#152221] truncate">{pat?.name ?? 'Paciente'}</p>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${meta.className}`}>
                        {meta.label}
                      </span>
                      {p.viewCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                          <Eye className="w-3 h-3" /> {p.viewCount} abertura(s)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5d6a68] mt-0.5 truncate">
                      {p.title} • {formatCentsBRL(p.finalCents)}
                      {p.lastViewedAt ? ` • Viu em ${formatDateTimeBR(p.lastViewedAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp text-xs py-2 px-3"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Chamar no WhatsApp
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <FmsEcosystemPromo variant="dashboard" />
    </div>
  );
}

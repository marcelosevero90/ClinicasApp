import { NextResponse } from 'next/server';
import { eq, desc, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { proposals, patients } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { getBaseUrl } from '@/lib/validators';
import {
  buildFollowupWhatsappDefault,
  buildRecallWhatsappDefault,
  buildWhatsappShareUrl,
} from '@/lib/notifications/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const db = await getDb();
  const baseUrl = getBaseUrl(req);
  const now = new Date();
  const nowMs = now.getTime();

  const [openProposals, allPatients] = await Promise.all([
    db
      .select()
      .from(proposals)
      .where(
        eq(proposals.clinicId, ctx.activeClinic.id)
      )
      .orderBy(desc(proposals.lastViewedAt), desc(proposals.createdAt)),
    db
      .select()
      .from(patients)
      .where(eq(patients.clinicId, ctx.activeClinic.id)),
  ]);

  const patMap = new Map(allPatients.map((p) => [p.id, p]));

  const followups = openProposals
    .filter((p) => ['sent', 'viewed', 'draft'].includes(p.status))
    .map((p) => {
      const pat = patMap.get(p.patientId);
      const refTime = new Date(p.sentAt ?? p.createdAt).getTime();
      const daysOpen = Math.max(0, Math.floor((nowMs - refTime) / 86400000));
      const suggestedStage = daysOpen >= 15 ? 3 : daysOpen >= 5 ? 2 : 1;
      const heat =
        p.viewCount >= 2 ? 'quente' : p.viewCount === 1 ? 'morno' : daysOpen >= 5 ? 'atencao' : 'novo';
      const publicUrl = `${baseUrl}/p/${p.publicToken}`;
      const message = buildFollowupWhatsappDefault({
        patientName: pat?.name ?? 'Paciente',
        clinicName: ctx.activeClinic.name,
        title: p.title,
        stage: suggestedStage,
        viewed: p.viewCount > 0,
        publicUrl,
      });

      return {
        id: p.id,
        title: p.title,
        status: p.status,
        finalCents: p.finalCents,
        viewCount: p.viewCount,
        lastViewedAt: p.lastViewedAt,
        followupStage: p.followupStage,
        lastFollowupAt: p.lastFollowupAt,
        daysOpen,
        suggestedStage,
        heat,
        patientName: pat?.name ?? 'Paciente',
        patientWhatsapp: pat?.whatsapp ?? '',
        publicUrl,
        defaultMessage: message,
        whatsappShareUrl: buildWhatsappShareUrl(pat?.whatsapp, message),
      };
    });

  // Ordena mais quentes primeiro
  const heatRank: Record<string, number> = { quente: 0, morno: 1, atencao: 2, novo: 3 };
  followups.sort((a, b) => (heatRank[a.heat] ?? 9) - (heatRank[b.heat] ?? 9));

  const recalls = allPatients
    .filter((p) => {
      if (!p.recallDueAt) return false;
      return new Date(p.recallDueAt).getTime() <= nowMs + 7 * 86400000;
    })
    .map((p) => {
      const procName = p.recallProcedure || 'revisão preventiva';
      const message = buildRecallWhatsappDefault({
        patientName: p.name,
        clinicName: ctx.activeClinic.name,
        procedureName: procName,
      });
      const dueDays = Math.floor((nowMs - new Date(p.recallDueAt!).getTime()) / 86400000);
      return {
        id: p.id,
        name: p.name,
        whatsapp: p.whatsapp,
        recallDueAt: p.recallDueAt,
        recallProcedure: procName,
        dueDays,
        defaultMessage: message,
        whatsappShareUrl: buildWhatsappShareUrl(p.whatsapp, message),
      };
    })
    .sort((a, b) => b.dueDays - a.dueDays);

  // Evita unused import lint warning
  void inArray;

  return NextResponse.json({
    ok: true,
    followups,
    recalls,
    openValueCents: followups.reduce((s, f) => s + f.finalCents, 0),
    autoBotEnabled: ctx.activeClinic.autoBotEnabled,
    hasWhatsappBot: ctx.hasWhatsappBot,
  });
}

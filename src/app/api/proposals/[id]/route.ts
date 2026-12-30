import { NextResponse } from 'next/server';
import { eq, and, desc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { proposals, patients, professionals, proposalViews } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { getBaseUrl, safeJsonParse } from '@/lib/validators';
import { buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const { id } = await context.params;
  const db = await getDb();
  const [prop] = await db
    .select()
    .from(proposals)
    .where(and(eq(proposals.id, id), eq(proposals.clinicId, ctx.activeClinic.id)))
    .limit(1);

  if (!prop) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });

  const [[patient], profRows, views] = await Promise.all([
    db.select().from(patients).where(eq(patients.id, prop.patientId)).limit(1),
    prop.professionalId
      ? db.select().from(professionals).where(eq(professionals.id, prop.professionalId)).limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(proposalViews)
      .where(eq(proposalViews.proposalId, prop.id))
      .orderBy(desc(proposalViews.viewedAt))
      .limit(20),
  ]);

  const publicUrl = `${getBaseUrl(req)}/p/${prop.publicToken}`;
  const waMsg = (prop.aiWhatsappMessage ?? '').replaceAll('{{LINK}}', publicUrl);

  return NextResponse.json({
    ok: true,
    item: {
      ...prop,
      patient,
      professional: profRows[0] ?? null,
      items: safeJsonParse(prop.itemsJson, []),
      aiBenefits: safeJsonParse(prop.aiBenefitsJson, []),
      aiCareSteps: safeJsonParse(prop.aiCareStepsJson, []),
      publicUrl,
      whatsappShareUrl: buildWhatsappShareUrl(patient?.whatsapp, waMsg),
      views,
    },
  });
}

const patchSchema = z.object({
  status: z.enum(['draft', 'sent', 'viewed', 'approved', 'lost', 'expired']).optional(),
  lostReason: z.string().trim().optional().nullable(),
  followupStage: z.number().int().min(0).max(5).optional(),
  markFollowupSent: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });

  const db = await getDb();
  const now = new Date();
  const d = parsed.data;

  const [existing] = await db
    .select()
    .from(proposals)
    .where(and(eq(proposals.id, id), eq(proposals.clinicId, ctx.activeClinic.id)))
    .limit(1);

  if (!existing) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });

  const nextStage = d.markFollowupSent ? existing.followupStage + 1 : d.followupStage;
  const nextFollowupAt = d.markFollowupSent
    ? nextStage === 1
      ? new Date(now.getTime() + 3 * 86400000)
      : nextStage === 2
      ? new Date(now.getTime() + 10 * 86400000)
      : null
    : undefined;

  const [updated] = await db
    .update(proposals)
    .set({
      ...(d.status !== undefined ? { status: d.status } : {}),
      ...(d.status === 'approved' && !existing.approvedAt ? { approvedAt: now } : {}),
      ...(d.status === 'sent' && !existing.sentAt ? { sentAt: now } : {}),
      ...(d.lostReason !== undefined ? { lostReason: d.lostReason || null } : {}),
      ...(nextStage !== undefined ? { followupStage: nextStage } : {}),
      ...(d.markFollowupSent ? { lastFollowupAt: now } : {}),
      ...(nextFollowupAt !== undefined ? { nextFollowupAt } : {}),
      updatedAt: now,
    })
    .where(eq(proposals.id, id))
    .returning();

  return NextResponse.json({ ok: true, item: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const { id } = await context.params;
  const db = await getDb();
  await db
    .delete(proposals)
    .where(and(eq(proposals.id, id), eq(proposals.clinicId, ctx.activeClinic.id)));
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { reviews, patients } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { newId, randomToken } from '@/lib/crypto';
import { getBaseUrl } from '@/lib/validators';
import { buildReviewInviteWhatsappDefault, buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const db = await getDb();
  const baseUrl = getBaseUrl(req);
  const [rows, patRows] = await Promise.all([
    db
      .select()
      .from(reviews)
      .where(eq(reviews.clinicId, ctx.activeClinic.id))
      .orderBy(desc(reviews.createdAt)),
    db.select().from(patients).where(eq(patients.clinicId, ctx.activeClinic.id)),
  ]);

  const patMap = new Map(patRows.map((p) => [p.id, p]));
  const items = rows.map((r) => {
    const pat = patMap.get(r.patientId);
    const reviewUrl = `${baseUrl}/avaliar/${r.publicToken}`;
    const msg = buildReviewInviteWhatsappDefault({
      patientName: pat?.name ?? 'Paciente',
      clinicName: ctx.activeClinic.name,
      reviewUrl,
    });
    return {
      ...r,
      patientName: pat?.name ?? 'Paciente',
      patientWhatsapp: pat?.whatsapp ?? '',
      reviewUrl,
      whatsappShareUrl: buildWhatsappShareUrl(pat?.whatsapp, msg),
    };
  });

  const answered = items.filter((r) => r.rating != null);
  const avgRating =
    answered.length > 0
      ? Number((answered.reduce((s, r) => s + (r.rating ?? 0), 0) / answered.length).toFixed(1))
      : 0;

  return NextResponse.json({
    ok: true,
    items,
    googleReviewUrl: ctx.activeClinic.googleReviewUrl,
    stats: {
      total: items.length,
      answered: answered.length,
      avgRating,
      needsAttention: items.filter((r) => r.status === 'needs_attention').length,
      redirected: items.filter((r) => r.redirectedToGoogle).length,
    },
  });
}

const createSchema = z.object({
  patientId: z.string().min(1),
  proposalId: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  if (!ctx.hasGoogleReviews) {
    return NextResponse.json(
      { error: 'O módulo de Avaliações Google está disponível a partir do plano Profissional.' },
      { status: 402 }
    );
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Selecione um paciente.' }, { status: 400 });

  const db = await getDb();
  const [pat] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, parsed.data.patientId))
    .limit(1);

  if (!pat || pat.clinicId !== ctx.activeClinic.id) {
    return NextResponse.json({ error: 'Paciente não encontrado.' }, { status: 404 });
  }

  const publicToken = randomToken(10);
  const referralCode = `IND-${pat.name.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'C')}${Math.floor(100 + Math.random() * 900)}`;

  const [created] = await db
    .insert(reviews)
    .values({
      id: newId('rev'),
      clinicId: ctx.activeClinic.id,
      patientId: pat.id,
      proposalId: parsed.data.proposalId || null,
      publicToken,
      referralCode,
      status: 'pending',
    })
    .returning();

  const reviewUrl = `${getBaseUrl(req)}/avaliar/${publicToken}`;
  const msg = buildReviewInviteWhatsappDefault({
    patientName: pat.name,
    clinicName: ctx.activeClinic.name,
    reviewUrl,
  });

  return NextResponse.json({
    ok: true,
    item: created,
    reviewUrl,
    whatsappShareUrl: buildWhatsappShareUrl(pat.whatsapp, msg),
  });
}

import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { reviews, clinics, patients } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = await getDb();
  const [rev] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.publicToken, token))
    .limit(1);

  if (!rev) return NextResponse.json({ error: 'Convite não encontrado.' }, { status: 404 });

  const [[clinic], [patient]] = await Promise.all([
    db.select().from(clinics).where(eq(clinics.id, rev.clinicId)).limit(1),
    db.select({ name: patients.name }).from(patients).where(eq(patients.id, rev.patientId)).limit(1),
  ]);

  return NextResponse.json({
    ok: true,
    review: {
      id: rev.id,
      rating: rev.rating,
      comment: rev.comment,
      referralCode: rev.referralCode,
      status: rev.status,
      patientName: patient?.name?.split(/\s+/)[0] ?? 'Paciente',
      clinicName: clinic?.name ?? 'Clínica',
      clinicWhatsapp: clinic?.whatsapp || clinic?.phone,
      googleReviewUrl: clinic?.googleReviewUrl || null,
      brandColor: clinic?.brandColor || '#0f766e',
    },
  });
}

const submitSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(800).optional().default(''),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const parsed = submitSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Nota inválida.' }, { status: 400 });

  const db = await getDb();
  const [rev] = await db
    .select()
    .from(reviews)
    .where(eq(reviews.publicToken, token))
    .limit(1);

  if (!rev) return NextResponse.json({ error: 'Convite não encontrado.' }, { status: 404 });

  const [clinic] = await db.select().from(clinics).where(eq(clinics.id, rev.clinicId)).limit(1);
  const { rating, comment } = parsed.data;
  const isHigh = rating >= 4;
  const suggested = isHigh
    ? comment ||
      `Atendimento excelente na ${clinic?.name ?? 'clínica'}! Equipe muito atenciosa, ambiente agradável e cuidado em cada detalhe. Recomendo muito!`
    : null;

  await db
    .update(reviews)
    .set({
      rating,
      comment: comment || null,
      aiSuggestedReview: suggested,
      redirectedToGoogle: isHigh && Boolean(clinic?.googleReviewUrl),
      status: isHigh ? 'completed' : 'needs_attention',
      answeredAt: new Date(),
    })
    .where(eq(reviews.id, rev.id));

  return NextResponse.json({
    ok: true,
    isHigh,
    suggestedReview: suggested,
    googleReviewUrl: isHigh ? clinic?.googleReviewUrl || null : null,
    referralCode: isHigh ? rev.referralCode : null,
  });
}

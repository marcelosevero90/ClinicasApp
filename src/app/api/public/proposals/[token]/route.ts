import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { proposals, clinics, patients, professionals, proposalViews } from '@/db/schema';
import { newId, sha256Hex } from '@/lib/crypto';
import { safeJsonParse } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const db = await getDb();
  const [prop] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.publicToken, token))
    .limit(1);

  if (!prop) {
    return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });
  }

  // Registra abertura (ignora bots óbvios)
  const ua = req.headers.get('user-agent') || '';
  const isBot = /bot|crawler|spider|whatsapp|facebookexternalhit|preview/i.test(ua);
  const now = new Date();
  if (!isBot) {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
    await db.insert(proposalViews).values({
      id: newId('pvw'),
      proposalId: prop.id,
      clinicId: prop.clinicId,
      ipHash: sha256Hex(ip).slice(0, 16),
      userAgent: ua.slice(0, 180),
      viewedAt: now,
    });
    await db
      .update(proposals)
      .set({
        viewCount: prop.viewCount + 1,
        firstViewedAt: prop.firstViewedAt ?? now,
        lastViewedAt: now,
        status: prop.status === 'sent' || prop.status === 'draft' ? 'viewed' : prop.status,
        updatedAt: now,
      })
      .where(eq(proposals.id, prop.id));
  }

  const [[clinic], [patient], profRows] = await Promise.all([
    db.select().from(clinics).where(eq(clinics.id, prop.clinicId)).limit(1),
    db
      .select({ name: patients.name })
      .from(patients)
      .where(eq(patients.id, prop.patientId))
      .limit(1),
    prop.professionalId
      ? db
          .select({ name: professionals.name, specialty: professionals.specialty, councilNumber: professionals.councilNumber })
          .from(professionals)
          .where(eq(professionals.id, prop.professionalId))
          .limit(1)
      : Promise.resolve([]),
  ]);

  return NextResponse.json({
    ok: true,
    proposal: {
      id: prop.id,
      publicToken: prop.publicToken,
      title: prop.title,
      segment: prop.segment,
      aiSummary: prop.aiSummary,
      aiBenefits: safeJsonParse(prop.aiBenefitsJson, []),
      aiRiskOfDelay: prop.aiRiskOfDelay,
      aiCareSteps: safeJsonParse(prop.aiCareStepsJson, []),
      items: safeJsonParse(prop.itemsJson, []),
      totalCents: prop.totalCents,
      discountCents: prop.discountCents,
      finalCents: prop.finalCents,
      installmentsCount: prop.installmentsCount,
      installmentValueCents: prop.installmentValueCents,
      paymentNotes: prop.paymentNotes,
      status: prop.status,
      approvedAt: prop.approvedAt,
      patientName: patient?.name ?? 'Paciente',
      professional: profRows[0] ?? null,
      clinic: clinic
        ? {
            name: clinic.name,
            segment: clinic.segment,
            councilReg: clinic.councilReg,
            whatsapp: clinic.whatsapp || clinic.phone,
            address: clinic.address,
            city: clinic.city,
            uf: clinic.uf,
            brandColor: clinic.brandColor,
          }
        : null,
    },
  });
}

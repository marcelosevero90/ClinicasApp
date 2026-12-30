import { NextResponse } from 'next/server';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { proposals, patients, professionals } from '@/db/schema';
import { getAuthContext, requireActiveSubscription, logAudit } from '@/lib/auth';
import { newId, randomToken } from '@/lib/crypto';
import { getBaseUrl, safeJsonParse } from '@/lib/validators';
import { buildProposalWhatsappDefault, buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const db = await getDb();
  const baseUrl = getBaseUrl(req);
  const [rows, patRows, proRows] = await Promise.all([
    db
      .select()
      .from(proposals)
      .where(eq(proposals.clinicId, ctx.activeClinic.id))
      .orderBy(desc(proposals.createdAt)),
    db.select().from(patients).where(eq(patients.clinicId, ctx.activeClinic.id)),
    db.select().from(professionals).where(eq(professionals.clinicId, ctx.activeClinic.id)),
  ]);

  const patMap = new Map(patRows.map((p) => [p.id, p]));
  const proMap = new Map(proRows.map((p) => [p.id, p]));

  const items = rows.map((r) => {
    const patient = patMap.get(r.patientId);
    const professional = r.professionalId ? proMap.get(r.professionalId) : null;
    const publicUrl = `${baseUrl}/p/${r.publicToken}`;
    const waMsg = (r.aiWhatsappMessage || '').replaceAll('{{LINK}}', publicUrl) ||
      buildProposalWhatsappDefault({
        patientName: patient?.name ?? 'Paciente',
        clinicName: ctx.activeClinic.name,
        title: r.title,
        finalCents: r.finalCents,
        installmentsCount: r.installmentsCount,
        installmentValueCents: r.installmentValueCents,
        publicUrl,
      });

    return {
      ...r,
      patientName: patient?.name ?? 'Paciente',
      patientWhatsapp: patient?.whatsapp ?? '',
      professionalName: professional?.name ?? null,
      items: safeJsonParse(r.itemsJson, []),
      aiBenefits: safeJsonParse(r.aiBenefitsJson, []),
      aiCareSteps: safeJsonParse(r.aiCareStepsJson, []),
      publicUrl,
      whatsappShareUrl: buildWhatsappShareUrl(patient?.whatsapp, waMsg),
    };
  });

  return NextResponse.json({ ok: true, items });
}

const itemSchema = z.object({
  name: z.string().trim().min(1),
  quantity: z.number().int().min(1).default(1),
  unitPriceCents: z.number().int().min(0),
  description: z.string().optional(),
});

const createSchema = z.object({
  patientId: z.string().min(1, 'Selecione o paciente.'),
  professionalId: z.string().optional().nullable(),
  title: z.string().trim().min(2),
  segment: z.enum(['odontologia', 'medica', 'estetica', 'hibrida']).optional(),
  rawDictation: z.string().optional().nullable(),
  aiSummary: z.string().optional().nullable(),
  aiBenefits: z.array(z.string()).optional(),
  aiRiskOfDelay: z.string().optional().nullable(),
  aiCareSteps: z.array(z.object({ step: z.string(), detail: z.string() })).optional(),
  aiWhatsappMessage: z.string().optional().nullable(),
  items: z.array(itemSchema).min(1, 'Adicione pelo menos um procedimento.'),
  discountCents: z.number().int().min(0).default(0),
  installmentsCount: z.number().int().min(1).max(36).default(1),
  paymentNotes: z.string().optional().nullable(),
  markAsSent: z.boolean().default(true),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  if (ctx.proposalsThisMonth >= ctx.monthlyProposalLimit) {
    return NextResponse.json(
      {
        error: `Você atingiu o limite de ${ctx.monthlyProposalLimit} propostas/mês do seu plano. Faça upgrade em /planos.`,
      },
      { status: 402 }
    );
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();
  const [patient] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, d.patientId))
    .limit(1);

  if (!patient || patient.clinicId !== ctx.activeClinic.id) {
    return NextResponse.json({ error: 'Paciente inválido.' }, { status: 404 });
  }

  const totalCents = d.items.reduce((sum, it) => sum + it.quantity * it.unitPriceCents, 0);
  const finalCents = Math.max(0, totalCents - d.discountCents);
  const installmentValueCents = Math.round(finalCents / d.installmentsCount);
  const publicToken = randomToken(10);
  const baseUrl = getBaseUrl(req);
  const publicUrl = `${baseUrl}/p/${publicToken}`;
  const now = new Date();
  const nextFollowup = new Date(now.getTime() + 2 * 86400000);

  const waMessage = d.aiWhatsappMessage
    ? d.aiWhatsappMessage.replaceAll('{{LINK}}', publicUrl)
    : buildProposalWhatsappDefault({
        patientName: patient.name,
        clinicName: ctx.activeClinic.name,
        title: d.title,
        finalCents,
        installmentsCount: d.installmentsCount,
        installmentValueCents,
        publicUrl,
      });

  const [created] = await db
    .insert(proposals)
    .values({
      id: newId('prp'),
      clinicId: ctx.activeClinic.id,
      patientId: d.patientId,
      professionalId: d.professionalId || null,
      publicToken,
      title: d.title,
      segment: d.segment ?? ctx.activeClinic.segment,
      rawDictation: d.rawDictation || null,
      aiSummary: d.aiSummary || null,
      aiBenefitsJson: JSON.stringify(d.aiBenefits ?? []),
      aiRiskOfDelay: d.aiRiskOfDelay || null,
      aiCareStepsJson: JSON.stringify(d.aiCareSteps ?? []),
      aiWhatsappMessage: waMessage,
      itemsJson: JSON.stringify(d.items),
      totalCents,
      discountCents: d.discountCents,
      finalCents,
      installmentsCount: d.installmentsCount,
      installmentValueCents,
      paymentNotes: d.paymentNotes || null,
      status: d.markAsSent ? 'sent' : 'draft',
      sentAt: d.markAsSent ? now : null,
      nextFollowupAt: d.markAsSent ? nextFollowup : null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await logAudit({
    clinicId: ctx.activeClinic.id,
    userId: ctx.user.id,
    action: 'CREATE_PROPOSAL',
    entity: 'proposal',
    entityId: created.id,
    metadata: { finalCents },
  });

  return NextResponse.json({
    ok: true,
    item: created,
    publicUrl,
    whatsappMessage: waMessage,
    whatsappShareUrl: buildWhatsappShareUrl(patient.whatsapp, waMessage),
  });
}

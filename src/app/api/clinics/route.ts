import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { clinics, clinicMembers, subscriptions } from '@/db/schema';
import { seedClinicStarterProcedures } from '@/db/seed';
import { createSessionCookie, getAuthContext, logAudit } from '@/lib/auth';
import { newId } from '@/lib/crypto';
import { onlyDigits } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  return NextResponse.json({ ok: true, clinics: ctx.clinics, activeClinicId: ctx.activeClinic.id });
}

const createSchema = z.object({
  name: z.string().trim().min(2),
  segment: z.enum(['odontologia', 'medica', 'estetica', 'hibrida']).default('odontologia'),
  whatsapp: z.string().optional(),
  city: z.string().optional(),
  uf: z.string().max(2).optional(),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const maxClinics = ctx.user.isSuperAdmin ? 999 : ctx.subscription?.maxClinics ?? 1;
  if (ctx.clinics.length >= maxClinics) {
    return NextResponse.json(
      { error: `Seu plano atual permite até ${maxClinics} clínica(s). Faça upgrade em /planos.` },
      { status: 402 }
    );
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados da clínica inválidos.' }, { status: 400 });
  }

  const db = await getDb();
  const clinicId = newId('cln');
  const now = new Date();

  await db.insert(clinics).values({
    id: clinicId,
    name: parsed.data.name,
    segment: parsed.data.segment,
    whatsapp: onlyDigits(parsed.data.whatsapp) || null,
    city: parsed.data.city || null,
    uf: parsed.data.uf?.toUpperCase() || null,
  });

  await db.insert(clinicMembers).values({
    id: newId('mem'),
    clinicId,
    userId: ctx.user.id,
    role: 'owner',
  });

  if (ctx.subscription) {
    await db.insert(subscriptions).values({
      id: newId('sub'),
      clinicId,
      planId: ctx.subscription.planId,
      status: ctx.subscription.status,
      provider: ctx.subscription.provider,
      monthlyProposalLimit: ctx.subscription.monthlyProposalLimit,
      currentPeriodStart: now,
      currentPeriodEnd: ctx.subscription.currentPeriodEnd,
    });
  }

  await seedClinicStarterProcedures(db, clinicId, parsed.data.segment);
  await createSessionCookie({
    userId: ctx.user.id,
    activeClinicId: clinicId,
    email: ctx.user.email,
  });

  await logAudit({
    clinicId,
    userId: ctx.user.id,
    action: 'CREATE_CLINIC',
    entity: 'clinic',
    entityId: clinicId,
  });

  return NextResponse.json({ ok: true, id: clinicId });
}

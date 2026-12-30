import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { clinics, subscriptions, plans } from '@/db/schema';
import { requireSuperAdmin } from '@/lib/auth';
import { newId } from '@/lib/crypto';

const schema = z.object({
  blocked: z.boolean().optional(),
  grantPlanId: z.string().optional(),
  days: z.number().int().min(1).max(365).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const { id } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });

  const db = await getDb();
  const now = new Date();

  if (parsed.data.blocked !== undefined) {
    await db
      .update(clinics)
      .set({ blockedAt: parsed.data.blocked ? now : null, updatedAt: now })
      .where(eq(clinics.id, id));
  }

  if (parsed.data.grantPlanId) {
    const [plan] = await db
      .select()
      .from(plans)
      .where(eq(plans.id, parsed.data.grantPlanId))
      .limit(1);
    if (!plan) return NextResponse.json({ error: 'Plano não encontrado.' }, { status: 404 });

    const days = parsed.data.days ?? 30;
    await db.insert(subscriptions).values({
      id: newId('sub'),
      clinicId: id,
      planId: plan.id,
      status: 'active',
      provider: 'manual_admin',
      monthlyProposalLimit: plan.monthlyProposalLimit,
      currentPeriodStart: now,
      currentPeriodEnd: new Date(now.getTime() + days * 86400000),
    });
  }

  return NextResponse.json({ ok: true });
}

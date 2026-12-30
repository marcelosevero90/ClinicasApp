import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { procedures } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  category: z.string().trim().optional().nullable(),
  defaultPriceCents: z.number().int().min(0).optional(),
  recallDays: z.number().int().min(15).max(1095).optional(),
  patientFriendlyDesc: z.string().trim().optional().nullable(),
  riskOfDelay: z.string().trim().optional().nullable(),
  active: z.boolean().optional(),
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
  const [item] = await db
    .update(procedures)
    .set(parsed.data)
    .where(and(eq(procedures.id, id), eq(procedures.clinicId, ctx.activeClinic.id)))
    .returning();

  if (!item) return NextResponse.json({ error: 'Procedimento não encontrado.' }, { status: 404 });
  return NextResponse.json({ ok: true, item });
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
    .delete(procedures)
    .where(and(eq(procedures.id, id), eq(procedures.clinicId, ctx.activeClinic.id)));
  return NextResponse.json({ ok: true });
}

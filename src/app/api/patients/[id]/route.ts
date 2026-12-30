import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { patients } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { onlyDigits } from '@/lib/validators';

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  whatsapp: z.string().trim().min(8).optional(),
  email: z.string().trim().optional().nullable(),
  lastVisitAt: z.string().optional().nullable(),
  recallDueAt: z.string().optional().nullable(),
  recallProcedure: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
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
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const d = parsed.data;
  const db = await getDb();
  const [updated] = await db
    .update(patients)
    .set({
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.whatsapp !== undefined ? { whatsapp: onlyDigits(d.whatsapp) } : {}),
      ...(d.email !== undefined ? { email: d.email || null } : {}),
      ...(d.lastVisitAt !== undefined
        ? { lastVisitAt: d.lastVisitAt ? new Date(d.lastVisitAt) : null }
        : {}),
      ...(d.recallDueAt !== undefined
        ? { recallDueAt: d.recallDueAt ? new Date(d.recallDueAt) : null }
        : {}),
      ...(d.recallProcedure !== undefined ? { recallProcedure: d.recallProcedure || null } : {}),
      ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(patients.id, id), eq(patients.clinicId, ctx.activeClinic.id)))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Paciente não encontrado.' }, { status: 404 });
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
    .delete(patients)
    .where(and(eq(patients.id, id), eq(patients.clinicId, ctx.activeClinic.id)));
  return NextResponse.json({ ok: true });
}

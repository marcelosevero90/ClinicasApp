import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { reviews } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';

const schema = z.object({
  status: z.enum(['pending', 'completed', 'needs_attention', 'resolved']),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const { id } = await context.params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Status inválido.' }, { status: 400 });

  const db = await getDb();
  const [updated] = await db
    .update(reviews)
    .set({ status: parsed.data.status })
    .where(and(eq(reviews.id, id), eq(reviews.clinicId, ctx.activeClinic.id)))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Avaliação não encontrada.' }, { status: 404 });
  return NextResponse.json({ ok: true, item: updated });
}

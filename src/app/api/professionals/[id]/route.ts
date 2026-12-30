import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { getDb } from '@/db';
import { professionals } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const { id } = await context.params;
  const db = await getDb();
  await db
    .delete(professionals)
    .where(and(eq(professionals.id, id), eq(professionals.clinicId, ctx.activeClinic.id)));
  return NextResponse.json({ ok: true });
}

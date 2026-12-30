import { NextResponse } from 'next/server';
import { eq, asc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { professionals } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { newId } from '@/lib/crypto';
import { onlyDigits } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const db = await getDb();
  const rows = await db
    .select()
    .from(professionals)
    .where(eq(professionals.clinicId, ctx.activeClinic.id))
    .orderBy(asc(professionals.name));
  return NextResponse.json({ ok: true, items: rows });
}

const createSchema = z.object({
  name: z.string().trim().min(2),
  specialty: z.string().trim().optional().nullable(),
  councilNumber: z.string().trim().optional().nullable(),
  whatsapp: z.string().trim().optional().nullable(),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Informe o nome do profissional.' }, { status: 400 });
  }

  const db = await getDb();
  const [row] = await db
    .insert(professionals)
    .values({
      id: newId('pro'),
      clinicId: ctx.activeClinic.id,
      name: parsed.data.name,
      specialty: parsed.data.specialty || null,
      councilNumber: parsed.data.councilNumber || null,
      whatsapp: onlyDigits(parsed.data.whatsapp) || null,
      active: true,
    })
    .returning();

  return NextResponse.json({ ok: true, item: row });
}

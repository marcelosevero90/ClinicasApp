import { NextResponse } from 'next/server';
import { eq, asc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { procedures } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { newId } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const db = await getDb();
  const rows = await db
    .select()
    .from(procedures)
    .where(eq(procedures.clinicId, ctx.activeClinic.id))
    .orderBy(asc(procedures.name));

  return NextResponse.json({ ok: true, items: rows });
}

const createSchema = z.object({
  name: z.string().trim().min(2),
  segment: z.enum(['odontologia', 'medica', 'estetica', 'hibrida']).optional(),
  category: z.string().trim().optional().nullable(),
  defaultPriceCents: z.number().int().min(0),
  recallDays: z.number().int().min(15).max(1095).default(180),
  patientFriendlyDesc: z.string().trim().optional().nullable(),
  riskOfDelay: z.string().trim().optional().nullable(),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados do procedimento inválidos.' }, { status: 400 });
  }

  const d = parsed.data;
  const db = await getDb();
  const [item] = await db
    .insert(procedures)
    .values({
      id: newId('prc'),
      clinicId: ctx.activeClinic.id,
      segment: d.segment ?? ctx.activeClinic.segment,
      name: d.name,
      category: d.category || null,
      defaultPriceCents: d.defaultPriceCents,
      recallDays: d.recallDays,
      patientFriendlyDesc: d.patientFriendlyDesc || null,
      riskOfDelay: d.riskOfDelay || null,
      active: true,
    })
    .returning();

  return NextResponse.json({ ok: true, item });
}

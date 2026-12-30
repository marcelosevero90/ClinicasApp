import { NextResponse } from 'next/server';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { patients } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { newId } from '@/lib/crypto';
import { onlyDigits } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim().toLowerCase();

  const db = await getDb();
  const rows = await db
    .select()
    .from(patients)
    .where(eq(patients.clinicId, ctx.activeClinic.id))
    .orderBy(desc(patients.createdAt));

  const filtered = q
    ? rows.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.whatsapp.includes(onlyDigits(q) || q) ||
          (r.recallProcedure ?? '').toLowerCase().includes(q)
      )
    : rows;

  return NextResponse.json({ ok: true, items: filtered });
}

const createSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do paciente.'),
  whatsapp: z.string().trim().min(8, 'Informe o WhatsApp com DDD.'),
  email: z.string().trim().optional().nullable(),
  cpf: z.string().trim().optional().nullable(),
  birthDate: z.string().trim().optional().nullable(),
  lastVisitAt: z.string().optional().nullable(),
  recallDueAt: z.string().optional().nullable(),
  recallProcedure: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();
  const now = new Date();
  const lastVisit = d.lastVisitAt ? new Date(d.lastVisitAt) : null;
  const recallDue = d.recallDueAt
    ? new Date(d.recallDueAt)
    : lastVisit
    ? new Date(lastVisit.getTime() + ctx.activeClinic.recallDaysDefault * 86400000)
    : null;

  const [item] = await db
    .insert(patients)
    .values({
      id: newId('pat'),
      clinicId: ctx.activeClinic.id,
      name: d.name,
      whatsapp: onlyDigits(d.whatsapp),
      email: d.email || null,
      cpf: onlyDigits(d.cpf) || null,
      birthDate: d.birthDate || null,
      lastVisitAt: lastVisit && !Number.isNaN(lastVisit.getTime()) ? lastVisit : null,
      recallDueAt: recallDue && !Number.isNaN(recallDue.getTime()) ? recallDue : null,
      recallProcedure: d.recallProcedure || null,
      notes: d.notes || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return NextResponse.json({ ok: true, item });
}

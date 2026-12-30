import { NextResponse } from 'next/server';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { objectionLogs, procedures } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { generateObjectionRepliesWithAI } from '@/lib/ai/deepseek';
import { newId } from '@/lib/crypto';
import { safeJsonParse } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const db = await getDb();
  const rows = await db
    .select()
    .from(objectionLogs)
    .where(eq(objectionLogs.clinicId, ctx.activeClinic.id))
    .orderBy(desc(objectionLogs.createdAt))
    .limit(15);

  return NextResponse.json({
    ok: true,
    items: rows.map((r) => ({
      ...r,
      replies: safeJsonParse(r.aiRepliesJson, []),
    })),
  });
}

const schema = z.object({
  objective: z.enum(['agendar', 'preco', 'medo', 'retorno', 'confirmacao']).default('agendar'),
  patientMessage: z.string().trim().min(3, 'Cole a mensagem ou dúvida do paciente.'),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  if (!ctx.hasCopilot) {
    return NextResponse.json(
      { error: 'O Copiloto de Objeções está disponível a partir do plano Profissional.' },
      { status: 402 }
    );
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  const procRows = await db
    .select({ name: procedures.name })
    .from(procedures)
    .where(eq(procedures.clinicId, ctx.activeClinic.id))
    .limit(12);

  const ai = await generateObjectionRepliesWithAI({
    clinicName: ctx.activeClinic.name,
    segment: ctx.activeClinic.segment,
    objective: parsed.data.objective,
    patientMessage: parsed.data.patientMessage,
    proceduresSummary: procRows.map((p) => p.name).join(', '),
  });

  await db.insert(objectionLogs).values({
    id: newId('obj'),
    clinicId: ctx.activeClinic.id,
    userId: ctx.user.id,
    objective: parsed.data.objective,
    patientMessage: parsed.data.patientMessage,
    aiRepliesJson: JSON.stringify(ai.replies),
  });

  return NextResponse.json({ ok: true, ...ai });
}

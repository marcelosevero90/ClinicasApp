import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { patients } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { newId } from '@/lib/crypto';
import { onlyDigits } from '@/lib/validators';

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const body = (await req.json().catch(() => null)) as { rawText?: string } | null;
  const lines = String(body?.rawText ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return NextResponse.json({ error: 'Cole pelo menos uma linha no formato Nome;WhatsApp;Procedimento.' }, { status: 400 });
  }

  const db = await getDb();
  let imported = 0;
  const now = new Date();
  const defaultRecall = new Date(now.getTime() - 86400000); // elegível para contato de retorno

  for (const line of lines.slice(0, 200)) {
    const parts = line.split(/[;,|\t]/).map((p) => p.trim());
    const name = parts[0];
    const phone = onlyDigits(parts[1] ?? '');
    const proc = parts[2] || 'Revisão / Consulta Preventiva';
    if (!name || phone.length < 10) continue;

    await db.insert(patients).values({
      id: newId('pat'),
      clinicId: ctx.activeClinic.id,
      name,
      whatsapp: phone,
      recallProcedure: proc,
      recallDueAt: defaultRecall,
      createdAt: now,
      updatedAt: now,
    });
    imported++;
  }

  if (imported === 0) {
    return NextResponse.json(
      { error: 'Nenhuma linha válida encontrada. Use: Nome;49999999999;Limpeza' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true, imported });
}

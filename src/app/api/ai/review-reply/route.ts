import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { generateReviewReplyWithAI } from '@/lib/ai/deepseek';

const schema = z.object({
  patientName: z.string().optional(),
  rating: z.number().int().min(1).max(5).default(5),
  comment: z.string().trim().min(1, 'Cole o comentário do paciente.'),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const ai = await generateReviewReplyWithAI({
    clinicName: ctx.activeClinic.name,
    patientName: parsed.data.patientName,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });

  return NextResponse.json({ ok: true, ...ai });
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { generateFollowupMessageWithAI } from '@/lib/ai/deepseek';
import { buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';

const schema = z.object({
  patientName: z.string().min(1),
  patientWhatsapp: z.string().optional(),
  title: z.string().min(1),
  kind: z.enum(['followup', 'recall']),
  stage: z.number().int().min(1).max(3).optional(),
  viewed: z.boolean().optional(),
  publicUrl: z.string().optional(),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });

  const d = parsed.data;
  const ai = await generateFollowupMessageWithAI({
    clinicName: ctx.activeClinic.name,
    patientName: d.patientName,
    title: d.title,
    kind: d.kind,
    stage: d.stage,
    viewed: d.viewed,
    publicUrl: d.publicUrl,
  });

  return NextResponse.json({
    ok: true,
    ...ai,
    whatsappShareUrl: buildWhatsappShareUrl(d.patientWhatsapp, ai.message),
  });
}

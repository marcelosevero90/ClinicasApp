import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { generateProposalWithAI } from '@/lib/ai/deepseek';

const bodySchema = z.object({
  patientName: z.string().trim().min(1),
  segment: z.enum(['odontologia', 'medica', 'estetica', 'hibrida']).optional(),
  rawDictation: z.string().optional().default(''),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        quantity: z.number().int().min(1).default(1),
        unitPriceCents: z.number().int().min(0),
        description: z.string().optional(),
      })
    )
    .min(1),
  discountCents: z.number().int().min(0).default(0),
  installmentsCount: z.number().int().min(1).max(36).default(1),
});

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Informe o paciente e ao menos um procedimento.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const totalCents = d.items.reduce((s, it) => s + it.quantity * it.unitPriceCents, 0);
  const finalCents = Math.max(0, totalCents - d.discountCents);
  const installmentValueCents = Math.round(finalCents / d.installmentsCount);

  const result = await generateProposalWithAI({
    clinicName: ctx.activeClinic.name,
    segment: d.segment ?? ctx.activeClinic.segment,
    patientName: d.patientName,
    rawDictation: d.rawDictation,
    items: d.items,
    finalCents,
    installmentsCount: d.installmentsCount,
    installmentValueCents,
  });

  return NextResponse.json({ ok: true, ...result });
}

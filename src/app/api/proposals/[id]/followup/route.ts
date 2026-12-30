import { NextResponse } from 'next/server';
import { eq, and } from 'drizzle-orm';
import { getDb } from '@/db';
import { proposals, patients } from '@/db/schema';
import { getAuthContext, requireActiveSubscription } from '@/lib/auth';
import { generateFollowupMessageWithAI } from '@/lib/ai/deepseek';
import { buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';
import { getBaseUrl } from '@/lib/validators';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const blocked = requireActiveSubscription(ctx);
  if (blocked) return blocked;

  const { id } = await context.params;
  const db = await getDb();
  const [prop] = await db
    .select()
    .from(proposals)
    .where(and(eq(proposals.id, id), eq(proposals.clinicId, ctx.activeClinic.id)))
    .limit(1);

  if (!prop) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });

  const [patient] = await db
    .select()
    .from(patients)
    .where(eq(patients.id, prop.patientId))
    .limit(1);

  const publicUrl = `${getBaseUrl(req)}/p/${prop.publicToken}`;
  const stage = Math.min(3, prop.followupStage + 1);

  const ai = await generateFollowupMessageWithAI({
    clinicName: ctx.activeClinic.name,
    patientName: patient?.name ?? 'Paciente',
    title: prop.title,
    kind: 'followup',
    stage,
    viewed: prop.viewCount > 0,
    publicUrl,
  });

  return NextResponse.json({
    ok: true,
    stage,
    message: ai.message,
    source: ai.source,
    whatsappShareUrl: buildWhatsappShareUrl(patient?.whatsapp, ai.message),
  });
}

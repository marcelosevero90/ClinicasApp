import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { proposals, clinics } from '@/db/schema';
import { buildWhatsappShareUrl } from '@/lib/notifications/whatsapp';

export async function POST(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const body = (await req.json().catch(() => ({}))) as { note?: string; action?: 'approve' | 'question' };
  const db = await getDb();

  const [prop] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.publicToken, token))
    .limit(1);

  if (!prop) {
    return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });
  }

  const [clinic] = await db.select().from(clinics).where(eq(clinics.id, prop.clinicId)).limit(1);
  const now = new Date();
  const isApprove = body.action !== 'question';

  if (isApprove) {
    await db
      .update(proposals)
      .set({
        status: 'approved',
        approvedAt: prop.approvedAt ?? now,
        patientFeedbackNote: body.note?.trim() || prop.patientFeedbackNote,
        nextFollowupAt: null,
        updatedAt: now,
      })
      .where(eq(proposals.id, prop.id));
  } else if (body.note?.trim()) {
    await db
      .update(proposals)
      .set({ patientFeedbackNote: body.note.trim(), updatedAt: now })
      .where(eq(proposals.id, prop.id));
  }

  const msg = isApprove
    ? `Olá! Acabei de aprovar o plano *${prop.title}* pelo link da ${clinic?.name ?? 'clínica'}. ${body.note?.trim() ? `Observação: ${body.note.trim()}. ` : ''}Podemos confirmar a agenda para início?`
    : `Olá! Estou vendo o plano *${prop.title}* da ${clinic?.name ?? 'clínica'} e fiquei com uma dúvida: ${body.note?.trim() || 'pode me ajudar?'}`;

  return NextResponse.json({
    ok: true,
    status: isApprove ? 'approved' : prop.status,
    whatsappShareUrl: buildWhatsappShareUrl(clinic?.whatsapp || clinic?.phone, msg),
  });
}

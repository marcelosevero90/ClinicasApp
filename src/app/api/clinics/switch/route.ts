import { NextResponse } from 'next/server';
import { createSessionCookie, getAuthContext } from '@/lib/auth';

export async function POST(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const { clinicId } = (await req.json().catch(() => ({}))) as { clinicId?: string };
  if (!clinicId || !ctx.clinics.some((c) => c.id === clinicId)) {
    return NextResponse.json({ error: 'Clínica não encontrada.' }, { status: 404 });
  }

  await createSessionCookie({
    userId: ctx.user.id,
    activeClinicId: clinicId,
    email: ctx.user.email,
  });

  return NextResponse.json({ ok: true, activeClinicId: clinicId });
}

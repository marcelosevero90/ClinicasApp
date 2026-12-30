import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { users, clinicMembers } from '@/db/schema';
import { createSessionCookie, verifyPassword } from '@/lib/auth';

const loginSchema = z.object({
  email: z.string().trim().email('E-mail inválido.').toLowerCase(),
  password: z.string().min(1, 'Informe sua senha.'),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 });
    }

    if (user.blockedAt) {
      return NextResponse.json(
        { error: 'Esta conta está bloqueada. Fale com o suporte.' },
        { status: 403 }
      );
    }

    const [firstMembership] = await db
      .select({ clinicId: clinicMembers.clinicId })
      .from(clinicMembers)
      .where(eq(clinicMembers.userId, user.id))
      .limit(1);

    if (!firstMembership) {
      return NextResponse.json(
        { error: 'Nenhuma clínica vinculada a este usuário.' },
        { status: 403 }
      );
    }

    await createSessionCookie({
      userId: user.id,
      activeClinicId: firstMembership.clinicId,
      email: user.email,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isSuperAdmin: user.isSuperAdmin,
      },
    });
  } catch (err) {
    console.error('Erro em POST /api/auth/login:', err);
    return NextResponse.json({ error: 'Erro ao realizar login.' }, { status: 500 });
  }
}

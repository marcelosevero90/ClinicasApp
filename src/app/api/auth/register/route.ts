import { NextResponse } from 'next/server';
import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { users, clinics, clinicMembers, subscriptions, professionals } from '@/db/schema';
import { seedClinicStarterProcedures } from '@/db/seed';
import { createSessionCookie, getAdminEmailList, hashPassword, logAudit } from '@/lib/auth';
import { newId } from '@/lib/crypto';
import { onlyDigits } from '@/lib/validators';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo.'),
  email: z.string().trim().email('Informe um e-mail válido.').toLowerCase(),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
  clinicName: z.string().trim().min(2, 'Informe o nome da clínica ou consultório.'),
  segment: z.enum(['odontologia', 'medica', 'estetica', 'hibrida']).default('odontologia'),
  whatsapp: z.string().trim().optional(),
  city: z.string().trim().optional(),
  uf: z.string().trim().max(2).optional(),
  acceptLgpd: z.literal(true, {
    errorMap: () => ({ message: 'Aceite os termos e a Política de Privacidade (LGPD).' }),
  }),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: 'Já existe uma conta cadastrada com este e-mail.' },
        { status: 409 }
      );
    }

    const [countRow] = await db.select({ count: sql<number>`count(*)::int` }).from(users);
    const isFirstUser = Number(countRow?.count ?? 0) === 0;
    const isSuperAdmin =
      isFirstUser || getAdminEmailList().includes(parsed.data.email.toLowerCase());

    const userId = newId('usr');
    const clinicId = newId('cln');
    const now = new Date();
    const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    await db.insert(users).values({
      id: userId,
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: hashPassword(parsed.data.password),
      isSuperAdmin,
      lgpdAcceptedAt: now,
    });

    await db.insert(clinics).values({
      id: clinicId,
      name: parsed.data.clinicName,
      segment: parsed.data.segment,
      whatsapp: onlyDigits(parsed.data.whatsapp) || null,
      email: parsed.data.email,
      city: parsed.data.city || null,
      uf: parsed.data.uf?.toUpperCase() || null,
      brandColor: '#0f766e',
    });

    await db.insert(clinicMembers).values({
      id: newId('mem'),
      clinicId,
      userId,
      role: 'owner',
    });

    await db.insert(professionals).values({
      id: newId('pro'),
      clinicId,
      name: parsed.data.name,
      specialty:
        parsed.data.segment === 'odontologia'
          ? 'Cirurgião-Dentista'
          : parsed.data.segment === 'estetica'
          ? 'Especialista em Estética'
          : 'Médico(a) Responsável',
      whatsapp: onlyDigits(parsed.data.whatsapp) || null,
      active: true,
    });

    // Trial automático de 14 dias com recursos completos (plano profissional)
    await db.insert(subscriptions).values({
      id: newId('sub'),
      clinicId,
      planId: 'profissional',
      status: 'trial',
      provider: 'trial',
      monthlyProposalLimit: 99999,
      currentPeriodStart: now,
      currentPeriodEnd: trialEnd,
    });

    await seedClinicStarterProcedures(db, clinicId, parsed.data.segment);

    await createSessionCookie({
      userId,
      activeClinicId: clinicId,
      email: parsed.data.email,
    });

    await logAudit({
      clinicId,
      userId,
      action: 'REGISTER_CLINIC',
      entity: 'clinic',
      entityId: clinicId,
      metadata: { segment: parsed.data.segment, isSuperAdmin },
    });

    return NextResponse.json({
      ok: true,
      user: { id: userId, name: parsed.data.name, email: parsed.data.email, isSuperAdmin },
      clinic: { id: clinicId, name: parsed.data.clinicName },
    });
  } catch (err) {
    console.error('Erro em POST /api/auth/register:', err);
    return NextResponse.json({ error: 'Não foi possível criar a conta.' }, { status: 500 });
  }
}

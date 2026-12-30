import crypto from 'node:crypto';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SignJWT, jwtVerify } from 'jose';
import { eq, and, desc, gte, sql } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  users,
  clinics,
  clinicMembers,
  subscriptions,
  plans,
  proposals,
  auditLogs,
} from '@/db/schema';
import { newId } from './crypto';
import { getMonthStartUtc } from './validators';

export const SESSION_COOKIE_NAME = 'clinicavende_session';

function getSessionSecret(): Uint8Array {
  const secret =
    process.env.SESSION_SECRET?.trim() ||
    'clinicavende-dev-session-secret-change-in-production-2026';
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export interface SessionPayload {
  userId: string;
  activeClinicId: string;
  email: string;
}

export async function createSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({
    userId: payload.userId,
    activeClinicId: payload.activeClinicId,
    email: payload.email,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('14d')
    .sign(getSessionSecret());

  const cookieStore = await cookies();
  const isSecure =
    process.env.VERCEL === '1' ||
    Boolean(process.env.NEXT_PUBLIC_APP_URL?.trim().startsWith('https://'));

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure,
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, getSessionSecret());
    if (!payload.userId || !payload.email) return null;
    return {
      userId: String(payload.userId),
      activeClinicId: String(payload.activeClinicId ?? ''),
      email: String(payload.email),
    };
  } catch {
    return null;
  }
}

export function getAdminEmailList(): string[] {
  return (process.env.ADMIN_EMAILS ?? 'marcelo.antonio.severo@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function logAudit(input: {
  clinicId?: string | null;
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  try {
    const db = await getDb();
    await db.insert(auditLogs).values({
      id: newId('aud'),
      clinicId: input.clinicId ?? null,
      userId: input.userId ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      metadataJson: input.metadata ? JSON.stringify(input.metadata) : null,
    });
  } catch {
    // Nunca quebra fluxo principal
  }
}

export interface AuthContext {
  user: {
    id: string;
    name: string;
    email: string;
    isSuperAdmin: boolean;
  };
  clinics: Array<{
    id: string;
    name: string;
    segment: string;
    city: string | null;
    uf: string | null;
    role: string;
    blockedAt: Date | null;
  }>;
  activeClinic: typeof clinics.$inferSelect;
  activeRole: string;
  subscription: (typeof subscriptions.$inferSelect & {
    planName: string;
    priceCents: number;
    includesWhatsappBot: boolean;
    includesCopilot: boolean;
    includesGoogleReviews: boolean;
    maxProfessionals: number;
    maxClinics: number;
  }) | null;
  trialDaysRemaining: number | null;
  isSubscriptionExpired: boolean;
  isReadOnly: boolean;
  hasWhatsappBot: boolean;
  hasCopilot: boolean;
  hasGoogleReviews: boolean;
  proposalsThisMonth: number;
  monthlyProposalLimit: number;
}

export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const session = await getSession();
  if (!session) return null;

  const db = await getDb();
  const [[user], memberships] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        isSuperAdmin: users.isSuperAdmin,
        blockedAt: users.blockedAt,
      })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1),
    db
      .select({
        role: clinicMembers.role,
        clinic: clinics,
      })
      .from(clinicMembers)
      .innerJoin(clinics, eq(clinicMembers.clinicId, clinics.id))
      .where(eq(clinicMembers.userId, session.userId)),
  ]);

  if (!user || user.blockedAt || memberships.length === 0) return null;

  const isSuperAdmin =
    Boolean(user.isSuperAdmin) || getAdminEmailList().includes(user.email.toLowerCase());

  const activeEntry =
    memberships.find((m) => m.clinic.id === session.activeClinicId) ?? memberships[0];

  const monthStart = getMonthStartUtc();
  const [subRows, [usageRow]] = await Promise.all([
    db
      .select({
        sub: subscriptions,
        planName: plans.name,
        priceCents: plans.priceCents,
        includesWhatsappBot: plans.includesWhatsappBot,
        includesCopilot: plans.includesCopilot,
        includesGoogleReviews: plans.includesGoogleReviews,
        maxProfessionals: plans.maxProfessionals,
        maxClinics: plans.maxClinics,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(subscriptions.planId, plans.id))
      .where(eq(subscriptions.clinicId, activeEntry.clinic.id))
      .orderBy(desc(subscriptions.createdAt))
      .limit(15),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(proposals)
      .where(
        and(
          eq(proposals.clinicId, activeEntry.clinic.id),
          gte(proposals.createdAt, monthStart)
        )
      ),
  ]);

  const now = new Date();
  const subRow =
    subRows.find(
      (r) =>
        r.sub.status === 'active' &&
        new Date(r.sub.currentPeriodEnd).getTime() > now.getTime()
    ) ??
    subRows.find(
      (r) =>
        r.sub.status === 'trial' &&
        new Date(r.sub.currentPeriodEnd).getTime() > now.getTime()
    ) ??
    subRows.find((r) => r.sub.status !== 'pending') ??
    subRows[0];

  const sub = subRow
    ? {
        ...subRow.sub,
        planName: subRow.planName,
        priceCents: subRow.priceCents,
        includesWhatsappBot: subRow.includesWhatsappBot,
        includesCopilot: subRow.includesCopilot,
        includesGoogleReviews: subRow.includesGoogleReviews,
        maxProfessionals: subRow.maxProfessionals,
        maxClinics: subRow.maxClinics,
      }
    : null;

  let trialDaysRemaining: number | null = null;
  let isSubscriptionExpired = false;
  if (!sub) {
    isSubscriptionExpired = true;
  } else if (sub.status === 'active') {
    isSubscriptionExpired = new Date(sub.currentPeriodEnd).getTime() <= now.getTime();
  } else if (sub.status === 'trial') {
    const diffMs = new Date(sub.currentPeriodEnd).getTime() - now.getTime();
    trialDaysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    isSubscriptionExpired = diffMs <= 0;
  } else {
    isSubscriptionExpired = true;
  }

  const isReadOnly = !isSuperAdmin && (isSubscriptionExpired || Boolean(activeEntry.clinic.blockedAt));
  const isTrialActive = sub?.status === 'trial' && !isSubscriptionExpired;

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuperAdmin,
    },
    clinics: memberships.map((m) => ({
      id: m.clinic.id,
      name: m.clinic.name,
      segment: m.clinic.segment,
      city: m.clinic.city,
      uf: m.clinic.uf,
      role: m.role,
      blockedAt: m.clinic.blockedAt,
    })),
    activeClinic: activeEntry.clinic,
    activeRole: activeEntry.role,
    subscription: sub,
    trialDaysRemaining,
    isSubscriptionExpired,
    isReadOnly,
    hasWhatsappBot:
      isSuperAdmin || (!isReadOnly && Boolean(sub?.includesWhatsappBot || isTrialActive)),
    hasCopilot:
      isSuperAdmin || (!isReadOnly && Boolean(sub?.includesCopilot || isTrialActive)),
    hasGoogleReviews:
      isSuperAdmin || (!isReadOnly && Boolean(sub?.includesGoogleReviews || isTrialActive)),
    proposalsThisMonth: Number(usageRow?.count ?? 0),
    monthlyProposalLimit: isSuperAdmin ? 99999 : sub?.monthlyProposalLimit ?? 60,
  };
});

export function requireActiveSubscription(ctx: AuthContext): NextResponse | null {
  if (!ctx.isReadOnly) return null;
  if (ctx.activeClinic.blockedAt) {
    return NextResponse.json(
      {
        error: 'Esta clínica está suspensa no momento. Entre em contato com o suporte.',
      },
      { status: 403 }
    );
  }
  return NextResponse.json(
    {
      error:
        'Seu período de teste ou assinatura expirou. Ative um plano em /planos para continuar criando propostas e usando a IA.',
    },
    { status: 402 }
  );
}

export async function requireSuperAdmin(): Promise<AuthContext | null> {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.user.isSuperAdmin) return null;
  return ctx;
}

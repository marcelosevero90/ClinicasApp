import { NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  clinics,
  users,
  subscriptions,
  payments,
  proposals,
  plans,
  platformSettings,
  whatsappDispatchLogs,
} from '@/db/schema';
import { requireSuperAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const db = await getDb();
  const [allClinics, allUsers, allSubs, allPayments, allProposals, allPlans, psetRows, waLogs] =
    await Promise.all([
      db.select().from(clinics).orderBy(desc(clinics.createdAt)),
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          isSuperAdmin: users.isSuperAdmin,
          blockedAt: users.blockedAt,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt)),
      db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)),
      db.select().from(payments).orderBy(desc(payments.createdAt)).limit(50),
      db
        .select({
          id: proposals.id,
          clinicId: proposals.clinicId,
          status: proposals.status,
          finalCents: proposals.finalCents,
        })
        .from(proposals),
      db.select().from(plans),
      db.select().from(platformSettings).where(eq(platformSettings.id, 'default')).limit(1),
      db
        .select()
        .from(whatsappDispatchLogs)
        .orderBy(desc(whatsappDispatchLogs.sentAt))
        .limit(30),
    ]);

  const planMap = new Map(allPlans.map((p) => [p.id, p]));
  const clinicMap = new Map(allClinics.map((c) => [c.id, c]));

  const clinicsData = allClinics.map((c) => {
    const cSubs = allSubs.filter((s) => s.clinicId === c.id);
    const activeSub =
      cSubs.find((s) => s.status === 'active') ??
      cSubs.find((s) => s.status === 'trial') ??
      cSubs[0] ??
      null;
    const cProps = allProposals.filter((p) => p.clinicId === c.id);
    const approvedCents = cProps
      .filter((p) => p.status === 'approved')
      .reduce((s, p) => s + p.finalCents, 0);

    return {
      ...c,
      planId: activeSub?.planId ?? null,
      planName: activeSub ? planMap.get(activeSub.planId)?.name ?? activeSub.planId : 'Sem plano',
      subscriptionStatus: activeSub?.status ?? 'none',
      currentPeriodEnd: activeSub?.currentPeriodEnd ?? null,
      proposalsCount: cProps.length,
      approvedCents,
    };
  });

  const pset = psetRows[0] ?? null;

  return NextResponse.json({
    ok: true,
    metrics: {
      totalClinics: allClinics.length,
      totalUsers: allUsers.length,
      totalProposals: allProposals.length,
      totalApprovedCents: allProposals
        .filter((p) => p.status === 'approved')
        .reduce((s, p) => s + p.finalCents, 0),
      totalPaidCents: allPayments
        .filter((p) => p.status === 'paid')
        .reduce((s, p) => s + p.amountCents, 0),
      activePaidSubs: allSubs.filter((s) => s.status === 'active').length,
      trialSubs: allSubs.filter((s) => s.status === 'trial').length,
    },
    clinics: clinicsData,
    payments: allPayments.map((p) => ({
      ...p,
      clinicName: clinicMap.get(p.clinicId)?.name ?? 'Clínica',
      planName: planMap.get(p.planId)?.name ?? p.planId,
    })),
    plans: allPlans,
    settings: {
      aiEnabled: pset?.aiEnabled ?? true,
      deepseekModel: pset?.deepseekModel ?? 'deepseek-chat',
      hasDeepseekKey: Boolean(pset?.deepseekApiKeyEnc || process.env.DEEPSEEK_API_KEY?.trim()),
      keySource: pset?.deepseekApiKeyEnc
        ? 'admin'
        : process.env.DEEPSEEK_API_KEY?.trim()
        ? 'env'
        : 'none',
      notifySenderName: pset?.notifySenderName ?? 'ClínicaVende',
      notifyWhatsappNumber: pset?.notifyWhatsappNumber ?? null,
      whatsappConnected: pset?.whatsappConnected ?? false,
      whatsappConnectedAt: pset?.whatsappConnectedAt ?? null,
    },
    waLogs,
  });
}

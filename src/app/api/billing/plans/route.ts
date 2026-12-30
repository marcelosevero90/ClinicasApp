import { NextResponse } from 'next/server';
import { asc } from 'drizzle-orm';
import { getDb } from '@/db';
import { plans } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { canAccessTestPlan, TEST_PLAN_ID } from '@/lib/billing/test-plan';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await getDb();
  const ctx = await getAuthContext().catch(() => null);
  const allowTest = canAccessTestPlan(ctx?.user.email);

  const allPlans = await db.select().from(plans).orderBy(asc(plans.sortOrder));
  const visible = allPlans.filter((p) => p.active || (allowTest && p.id === TEST_PLAN_ID));

  return NextResponse.json({ ok: true, plans: visible });
}

import Link from 'next/link';
import { asc } from 'drizzle-orm';
import { ArrowLeft } from 'lucide-react';
import { getDb } from '@/db';
import { plans } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { canAccessTestPlan, TEST_PLAN_ID } from '@/lib/billing/test-plan';
import { BrandLogo } from '@/components/BrandLogo';
import { PricingPlansSection } from '@/components/PricingPlansSection';
import { FmsEcosystemPromo } from '@/components/FmsEcosystemPromo';

export const dynamic = 'force-dynamic';

export default async function PlanosPage() {
  const [db, ctx] = await Promise.all([getDb(), getAuthContext().catch(() => null)]);
  const allPlans = await db.select().from(plans).orderBy(asc(plans.sortOrder));
  const allowTest = canAccessTestPlan(ctx?.user.email);
  const visiblePlans = allPlans.filter(
    (p) => p.active || (allowTest && p.id === TEST_PLAN_ID)
  );

  return (
    <div className="min-h-screen bg-[#f7f6f2] pb-16">
      <header className="bg-white border-b border-[#e5e2d9]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href={ctx ? '/app' : '/'}>
            <BrandLogo />
          </Link>
          <Link href={ctx ? '/app' : '/'} className="btn-secondary text-sm py-2 px-3.5">
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 pt-12 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-3xl font-extrabold text-[#152221]">Planos ClínicaVende</h1>
          <p className="text-[#5d6a68] mt-2">
            Escolha seu plano e pague com Pix transparente (liberação automática em segundos) ou cartão via Mercado Pago.
          </p>
        </div>
        <PricingPlansSection
          plans={visiblePlans}
          isAuthenticated={Boolean(ctx)}
          currentPlanId={ctx?.subscription?.planId ?? null}
        />
      </main>
      <FmsEcosystemPromo variant="landing" />
    </div>
  );
}

import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { plans, subscriptions, payments } from '@/db/schema';
import { getAuthContext, logAudit } from '@/lib/auth';
import { newId } from '@/lib/crypto';
import { getBaseUrl } from '@/lib/validators';
import {
  createMercadoPagoCheckoutPreference,
  createMercadoPagoPixPayment,
  createMercadoPagoSubscription,
} from '@/lib/billing/mercadopago';
import { canAccessTestPlan, TEST_PLAN_ID } from '@/lib/billing/test-plan';

export async function POST(req: Request) {
  try {
    const ctx = await getAuthContext();
    if (!ctx) {
      return NextResponse.json(
        { error: 'Faça login ou crie sua conta para assinar um plano.' },
        { status: 401 }
      );
    }

    const { planId, billingMode } = (await req.json().catch(() => ({}))) as {
      planId?: string;
      billingMode?: 'pix' | 'checkout_pro' | 'recurring';
    };

    if (!planId) {
      return NextResponse.json({ error: 'Plano não informado.' }, { status: 400 });
    }
    if (planId === TEST_PLAN_ID && !canAccessTestPlan(ctx.user.email)) {
      return NextResponse.json(
        { error: 'Plano exclusivo da conta administradora.' },
        { status: 403 }
      );
    }

    const mode: 'pix' | 'checkout_pro' | 'recurring' =
      billingMode === 'recurring'
        ? 'recurring'
        : billingMode === 'checkout_pro'
        ? 'checkout_pro'
        : 'pix';

    const db = await getDb();
    const [plan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1);
    if (!plan) return NextResponse.json({ error: 'Plano não encontrado.' }, { status: 404 });
    if (!plan.active && plan.id !== TEST_PLAN_ID) {
      return NextResponse.json({ error: 'Plano indisponível.' }, { status: 400 });
    }

    const baseUrl = getBaseUrl(req);
    const subscriptionId = newId('sub');
    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    if (mode === 'pix') {
      const mpPix = await createMercadoPagoPixPayment({
        subscriptionId,
        clinicId: ctx.activeClinic.id,
        payerEmail: ctx.user.email,
        payerName: ctx.user.name,
        payerDocument: ctx.activeClinic.cnpj,
        planId: plan.id,
        planName: plan.name,
        priceCents: plan.priceCents,
        baseUrl,
      });

      await db.insert(subscriptions).values({
        id: subscriptionId,
        clinicId: ctx.activeClinic.id,
        planId: plan.id,
        status: mpPix.status,
        provider: mpPix.provider,
        externalId: mpPix.externalId,
        initPointUrl: mpPix.ticketUrl,
        monthlyProposalLimit: plan.monthlyProposalLimit,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      });

      await db.insert(payments).values({
        id: newId('pay'),
        clinicId: ctx.activeClinic.id,
        subscriptionId,
        planId: plan.id,
        amountCents: plan.priceCents,
        status: mpPix.status === 'active' ? 'paid' : 'pending',
        provider: mpPix.provider,
        externalId: mpPix.externalId,
        dueDate: now,
        paidAt: mpPix.status === 'active' ? now : null,
        notes:
          mpPix.provider === 'sandbox'
            ? 'Pagamento Pix simulado (Sandbox)'
            : 'Pix Transparente Mercado Pago — aguardando pagamento',
      });

      await logAudit({
        clinicId: ctx.activeClinic.id,
        userId: ctx.user.id,
        action: 'SUBSCRIBE_PLAN_PIX',
        entity: 'subscription',
        entityId: mpPix.externalId,
        metadata: { planId: plan.id, provider: mpPix.provider, status: mpPix.status },
      });

      return NextResponse.json({
        ok: true,
        provider: mpPix.provider === 'sandbox' ? 'sandbox' : 'mercadopago_pix',
        status: mpPix.status,
        mode: 'pix',
        subscriptionId,
        paymentId: mpPix.externalId,
        qrCode: mpPix.qrCode,
        qrCodeBase64: mpPix.qrCodeBase64,
        ticketUrl: mpPix.ticketUrl,
        expiresAt: mpPix.expiresAt,
        amountCents: plan.priceCents,
        planName: plan.name,
      });
    }

    const mp =
      mode === 'recurring'
        ? await createMercadoPagoSubscription({
            subscriptionId,
            clinicId: ctx.activeClinic.id,
            payerEmail: ctx.user.email,
            planId: plan.id,
            planName: plan.name,
            priceCents: plan.priceCents,
            backUrl: `${baseUrl}/app`,
          })
        : await createMercadoPagoCheckoutPreference({
            subscriptionId,
            clinicId: ctx.activeClinic.id,
            payerEmail: ctx.user.email,
            planId: plan.id,
            planName: plan.name,
            priceCents: plan.priceCents,
            baseUrl,
          });

    await db.insert(subscriptions).values({
      id: subscriptionId,
      clinicId: ctx.activeClinic.id,
      planId: plan.id,
      status: mp.status,
      provider: mp.provider,
      externalId: mp.externalId,
      initPointUrl: mp.initPointUrl,
      monthlyProposalLimit: plan.monthlyProposalLimit,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
    });

    await db.insert(payments).values({
      id: newId('pay'),
      clinicId: ctx.activeClinic.id,
      subscriptionId,
      planId: plan.id,
      amountCents: plan.priceCents,
      status: mp.status === 'active' ? 'paid' : 'pending',
      provider: mp.provider,
      externalId: mp.externalId,
      dueDate: now,
      paidAt: mp.status === 'active' ? now : null,
      notes:
        mp.provider === 'sandbox'
          ? 'Pagamento simulado (Sandbox)'
          : mode === 'recurring'
          ? 'Assinatura recorrente Mercado Pago'
          : 'Checkout Pro Mercado Pago (Pix/Cartão/Boleto)',
    });

    return NextResponse.json({
      ok: true,
      provider: mp.provider,
      status: mp.status,
      mode,
      redirectUrl: mp.initPointUrl,
    });
  } catch (err) {
    console.error('Erro em POST /api/billing/checkout:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Erro ao iniciar pagamento.' },
      { status: 500 }
    );
  }
}

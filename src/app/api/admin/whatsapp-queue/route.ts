import { NextResponse } from 'next/server';
import { eq, desc, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import {
  clinics,
  patients,
  plans,
  platformSettings,
  proposals,
  reviews,
  subscriptions,
  whatsappDispatchLogs,
} from '@/db/schema';
import { requireSuperAdmin } from '@/lib/auth';
import {
  buildFollowupWhatsappDefault,
  buildRecallWhatsappDefault,
  buildReviewInviteWhatsappDefault,
  normalizeBrWhatsapp,
} from '@/lib/notifications/whatsapp';
import { getBaseUrl, getBrDateKey } from '@/lib/validators';

export const dynamic = 'force-dynamic';

async function authorizeQueueRequest(req: Request): Promise<boolean> {
  const secret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get('authorization');
  if (secret && authHeader === `Bearer ${secret}`) return true;
  const admin = await requireSuperAdmin().catch(() => null);
  return Boolean(admin);
}

export interface WhatsappQueueItem {
  jobKey: string;
  kind: 'proposal_followup' | 'patient_recall' | 'review_invite';
  clinicId: string;
  clinicName: string;
  proposalId: string | null;
  recipientName: string;
  phone: string;
  message: string;
  scheduledFor: string | null;
}

export async function GET(req: Request) {
  if (!(await authorizeQueueRequest(req))) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const db = await getDb();
  const baseUrl = getBaseUrl(req);
  const now = new Date();
  const nowMs = now.getTime();
  const todayKey = getBrDateKey(now);

  const [activeClinics, allSubs, allPlans, allLogs, allProposals, allPatients, allReviews] =
    await Promise.all([
      db.select().from(clinics).where(isNull(clinics.blockedAt)),
      db.select().from(subscriptions).orderBy(desc(subscriptions.createdAt)),
      db.select().from(plans),
      db.select({ jobKey: whatsappDispatchLogs.jobKey }).from(whatsappDispatchLogs),
      db.select().from(proposals).orderBy(desc(proposals.createdAt)),
      db.select().from(patients),
      db.select().from(reviews).where(eq(reviews.status, 'pending')),
    ]);

  const planMap = new Map(allPlans.map((p) => [p.id, p]));
  const sentKeys = new Set(allLogs.map((l) => l.jobKey));
  const patMap = new Map(allPatients.map((p) => [p.id, p]));

  // Clínicas elegíveis: assinatura ativa com incluiWhatsappBot ou trial válido + autoBotEnabled
  const eligibleClinics = activeClinics.filter((c) => {
    if (!c.autoBotEnabled) return false;
    const cSubs = allSubs.filter((s) => s.clinicId === c.id);
    return cSubs.some((s) => {
      if (new Date(s.currentPeriodEnd).getTime() <= nowMs) return false;
      if (s.status === 'trial') return true;
      if (s.status === 'active') {
        const plan = planMap.get(s.planId);
        return Boolean(plan?.includesWhatsappBot);
      }
      return false;
    });
  });

  const items: WhatsappQueueItem[] = [];

  for (const clinic of eligibleClinics) {
    // 1. Follow-up automático de propostas (D+2, D+5, D+15)
    const clinicProps = allProposals.filter(
      (p) => p.clinicId === clinic.id && (p.status === 'sent' || p.status === 'viewed')
    );

    for (const prop of clinicProps) {
      if (prop.followupStage >= 3) continue;
      const refTime = new Date(prop.sentAt ?? prop.createdAt).getTime();
      const daysOpen = Math.floor((nowMs - refTime) / 86400000);

      let targetStage = 0;
      if (prop.followupStage === 0 && daysOpen >= 2 && clinic.followupD2Enabled) targetStage = 1;
      else if (prop.followupStage === 1 && daysOpen >= 5 && clinic.followupD5Enabled) targetStage = 2;
      else if (prop.followupStage === 2 && daysOpen >= 15 && clinic.followupD15Enabled) targetStage = 3;

      if (targetStage === 0) continue;

      const jobKey = `fup:${prop.id}:s${targetStage}`;
      if (sentKeys.has(jobKey)) continue;

      const pat = patMap.get(prop.patientId);
      const phone = normalizeBrWhatsapp(pat?.whatsapp);
      if (!phone) continue;

      items.push({
        jobKey,
        kind: 'proposal_followup',
        clinicId: clinic.id,
        clinicName: clinic.name,
        proposalId: prop.id,
        recipientName: pat?.name ?? 'Paciente',
        phone,
        message: buildFollowupWhatsappDefault({
          patientName: pat?.name ?? 'Paciente',
          clinicName: clinic.name,
          title: prop.title,
          stage: targetStage,
          viewed: prop.viewCount > 0,
          publicUrl: `${baseUrl}/p/${prop.publicToken}`,
        }),
        scheduledFor: now.toISOString(),
      });
    }

    // 2. Retorno periódico / Recall (6 meses / vencido)
    if (clinic.recallEnabled) {
      const duePatients = allPatients.filter(
        (p) =>
          p.clinicId === clinic.id &&
          p.recallDueAt &&
          new Date(p.recallDueAt).getTime() <= nowMs
      );
      for (const pat of duePatients.slice(0, 20)) {
        const monthBucket = todayKey.slice(0, 7);
        const jobKey = `rec:${pat.id}:${monthBucket}`;
        if (sentKeys.has(jobKey)) continue;
        const phone = normalizeBrWhatsapp(pat.whatsapp);
        if (!phone) continue;

        items.push({
          jobKey,
          kind: 'patient_recall',
          clinicId: clinic.id,
          clinicName: clinic.name,
          proposalId: null,
          recipientName: pat.name,
          phone,
          message: buildRecallWhatsappDefault({
            patientName: pat.name,
            clinicName: clinic.name,
            procedureName: pat.recallProcedure || 'revisão preventiva',
          }),
          scheduledFor: pat.recallDueAt ? new Date(pat.recallDueAt).toISOString() : now.toISOString(),
        });
      }
    }

    // 3. Convites pendentes de avaliação Google
    const clinicReviews = allReviews.filter((r) => r.clinicId === clinic.id);
    for (const rev of clinicReviews.slice(0, 15)) {
      const jobKey = `rev:${rev.id}`;
      if (sentKeys.has(jobKey)) continue;
      const pat = patMap.get(rev.patientId);
      const phone = normalizeBrWhatsapp(pat?.whatsapp);
      if (!phone) continue;

      items.push({
        jobKey,
        kind: 'review_invite',
        clinicId: clinic.id,
        clinicName: clinic.name,
        proposalId: rev.proposalId,
        recipientName: pat?.name ?? 'Paciente',
        phone,
        message: buildReviewInviteWhatsappDefault({
          patientName: pat?.name ?? 'Paciente',
          clinicName: clinic.name,
          reviewUrl: `${baseUrl}/avaliar/${rev.publicToken}`,
        }),
        scheduledFor: rev.createdAt.toISOString(),
      });
    }
  }

  return NextResponse.json({
    ok: true,
    todayKey,
    generatedAt: now.toISOString(),
    count: items.length,
    items,
  });
}

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('ack'),
    jobKey: z.string().min(1).max(200),
    kind: z.enum(['proposal_followup', 'patient_recall', 'review_invite']),
    clinicId: z.string().optional().nullable(),
    proposalId: z.string().optional().nullable(),
    recipientPhone: z.string().optional().nullable(),
    payloadPreview: z.string().optional().nullable(),
  }),
  z.object({
    action: z.literal('heartbeat'),
    connected: z.boolean(),
    phoneNumber: z.string().optional().nullable(),
  }),
]);

export async function POST(req: Request) {
  if (!(await authorizeQueueRequest(req))) {
    return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
  }

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Payload inválido.' },
      { status: 400 }
    );
  }

  const db = await getDb();
  const now = new Date();

  if (parsed.data.action === 'ack') {
    const d = parsed.data;
    await db
      .insert(whatsappDispatchLogs)
      .values({
        jobKey: d.jobKey,
        clinicId: d.clinicId || null,
        kind: d.kind,
        recipientPhone: d.recipientPhone || null,
        payloadPreview: d.payloadPreview?.slice(0, 240) || null,
        sentAt: now,
      })
      .onConflictDoNothing({ target: whatsappDispatchLogs.jobKey });

    if (d.kind === 'proposal_followup' && d.proposalId) {
      const stageMatch = d.jobKey.match(/:s(\d)$/);
      const nextStage = stageMatch ? Number(stageMatch[1]) : 1;
      await db
        .update(proposals)
        .set({
          followupStage: nextStage,
          lastFollowupAt: now,
          updatedAt: now,
        })
        .where(eq(proposals.id, d.proposalId));
    }

    return NextResponse.json({ ok: true, ack: d.jobKey });
  }

  const [existing] = await db
    .select()
    .from(platformSettings)
    .where(eq(platformSettings.id, 'default'))
    .limit(1);

  await db
    .insert(platformSettings)
    .values({
      id: 'default',
      notifySenderName: existing?.notifySenderName || 'ClínicaVende',
      notifyWhatsappNumber:
        parsed.data.phoneNumber?.trim() || existing?.notifyWhatsappNumber || null,
      whatsappConnected: parsed.data.connected,
      whatsappConnectedAt: parsed.data.connected ? now : null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: platformSettings.id,
      set: {
        ...(parsed.data.phoneNumber?.trim()
          ? { notifyWhatsappNumber: parsed.data.phoneNumber.trim() }
          : {}),
        whatsappConnected: parsed.data.connected,
        whatsappConnectedAt: parsed.data.connected
          ? existing?.whatsappConnectedAt ?? now
          : null,
        updatedAt: now,
      },
    });

  return NextResponse.json({ ok: true, connected: parsed.data.connected });
}

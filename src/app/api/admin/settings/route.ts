import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { platformSettings } from '@/db/schema';
import { requireSuperAdmin } from '@/lib/auth';
import { encryptSecret } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

const postSchema = z.object({
  deepseekApiKey: z.string().trim().optional(),
  clearDeepseekKey: z.boolean().optional(),
  deepseekModel: z.string().trim().min(2).max(60).optional(),
  aiEnabled: z.boolean().optional(),
  notifySenderName: z.string().trim().min(2).max(60).optional(),
  notifyWhatsappNumber: z.string().trim().optional().nullable(),
});

export async function POST(req: Request) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(platformSettings)
    .where(eq(platformSettings.id, 'default'))
    .limit(1);

  const d = parsed.data;
  const nextKeyEnc = d.clearDeepseekKey
    ? null
    : d.deepseekApiKey && d.deepseekApiKey.length >= 10
    ? encryptSecret(d.deepseekApiKey)
    : existing?.deepseekApiKeyEnc ?? null;

  await db
    .insert(platformSettings)
    .values({
      id: 'default',
      deepseekApiKeyEnc: nextKeyEnc,
      deepseekModel: d.deepseekModel ?? existing?.deepseekModel ?? 'deepseek-chat',
      aiEnabled: d.aiEnabled ?? existing?.aiEnabled ?? true,
      notifySenderName: d.notifySenderName ?? existing?.notifySenderName ?? 'ClínicaVende',
      notifyWhatsappNumber:
        d.notifyWhatsappNumber !== undefined
          ? d.notifyWhatsappNumber || null
          : existing?.notifyWhatsappNumber ?? null,
      whatsappConnected: existing?.whatsappConnected ?? false,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: platformSettings.id,
      set: {
        deepseekApiKeyEnc: nextKeyEnc,
        deepseekModel: d.deepseekModel ?? existing?.deepseekModel ?? 'deepseek-chat',
        aiEnabled: d.aiEnabled ?? existing?.aiEnabled ?? true,
        notifySenderName: d.notifySenderName ?? existing?.notifySenderName ?? 'ClínicaVende',
        notifyWhatsappNumber:
          d.notifyWhatsappNumber !== undefined
            ? d.notifyWhatsappNumber || null
            : existing?.notifyWhatsappNumber ?? null,
        updatedAt: new Date(),
      },
    });

  return NextResponse.json({ ok: true });
}

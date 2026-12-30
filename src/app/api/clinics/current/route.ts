import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db';
import { clinics } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';
import { onlyDigits } from '@/lib/validators';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  return NextResponse.json({ ok: true, clinic: ctx.activeClinic });
}

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  segment: z.enum(['odontologia', 'medica', 'estetica', 'hibrida']).optional(),
  cnpj: z.string().trim().optional().nullable(),
  councilReg: z.string().trim().optional().nullable(),
  whatsapp: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  email: z.string().trim().optional().nullable(),
  address: z.string().trim().optional().nullable(),
  city: z.string().trim().optional().nullable(),
  uf: z.string().trim().max(2).optional().nullable(),
  googleReviewUrl: z.string().trim().optional().nullable(),
  brandColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  followupD2Enabled: z.boolean().optional(),
  followupD5Enabled: z.boolean().optional(),
  followupD15Enabled: z.boolean().optional(),
  recallEnabled: z.boolean().optional(),
  recallDaysDefault: z.number().int().min(30).max(730).optional(),
  autoBotEnabled: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const db = await getDb();
  const [updated] = await db
    .update(clinics)
    .set({
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.segment !== undefined ? { segment: d.segment } : {}),
      ...(d.cnpj !== undefined ? { cnpj: onlyDigits(d.cnpj) || null } : {}),
      ...(d.councilReg !== undefined ? { councilReg: d.councilReg || null } : {}),
      ...(d.whatsapp !== undefined ? { whatsapp: onlyDigits(d.whatsapp) || null } : {}),
      ...(d.phone !== undefined ? { phone: onlyDigits(d.phone) || null } : {}),
      ...(d.email !== undefined ? { email: d.email || null } : {}),
      ...(d.address !== undefined ? { address: d.address || null } : {}),
      ...(d.city !== undefined ? { city: d.city || null } : {}),
      ...(d.uf !== undefined ? { uf: d.uf ? d.uf.toUpperCase() : null } : {}),
      ...(d.googleReviewUrl !== undefined ? { googleReviewUrl: d.googleReviewUrl || null } : {}),
      ...(d.brandColor !== undefined ? { brandColor: d.brandColor } : {}),
      ...(d.followupD2Enabled !== undefined ? { followupD2Enabled: d.followupD2Enabled } : {}),
      ...(d.followupD5Enabled !== undefined ? { followupD5Enabled: d.followupD5Enabled } : {}),
      ...(d.followupD15Enabled !== undefined ? { followupD15Enabled: d.followupD15Enabled } : {}),
      ...(d.recallEnabled !== undefined ? { recallEnabled: d.recallEnabled } : {}),
      ...(d.recallDaysDefault !== undefined ? { recallDaysDefault: d.recallDaysDefault } : {}),
      ...(d.autoBotEnabled !== undefined ? { autoBotEnabled: d.autoBotEnabled } : {}),
      updatedAt: new Date(),
    })
    .where(eq(clinics.id, ctx.activeClinic.id))
    .returning();

  return NextResponse.json({ ok: true, clinic: updated });
}

import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db';
import { patients, procedures, proposals, reviews, auditLogs } from '@/db/schema';
import { getAuthContext } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const db = await getDb();
  const [patRows, procRows, propRows, revRows, audRows] = await Promise.all([
    db.select().from(patients).where(eq(patients.clinicId, ctx.activeClinic.id)),
    db.select().from(procedures).where(eq(procedures.clinicId, ctx.activeClinic.id)),
    db.select().from(proposals).where(eq(proposals.clinicId, ctx.activeClinic.id)),
    db.select().from(reviews).where(eq(reviews.clinicId, ctx.activeClinic.id)),
    db.select().from(auditLogs).where(eq(auditLogs.clinicId, ctx.activeClinic.id)),
  ]);

  return new NextResponse(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        clinic: ctx.activeClinic,
        patients: patRows,
        procedures: procRows,
        proposals: propRows,
        reviews: revRows,
        auditLogs: audRows,
      },
      null,
      2
    ),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="clinicavende-lgpd-${ctx.activeClinic.id}.json"`,
      },
    }
  );
}

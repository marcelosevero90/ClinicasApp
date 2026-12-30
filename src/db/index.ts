import path from 'node:path';
import fs from 'node:fs';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { INIT_DDL } from './init-sql';
import { runSeed } from './seed';

export type AppDatabase = NodePgDatabase<typeof schema>;
export type DbMode = 'postgres' | 'pglite_disk' | 'pglite_memory';

type GlobalDbState = {
  db?: AppDatabase;
  initPromise?: Promise<AppDatabase>;
  mode?: DbMode;
};

const g = globalThis as unknown as { __clinicaVendeDb?: GlobalDbState };
if (!g.__clinicaVendeDb) {
  g.__clinicaVendeDb = {};
}

export function resolvePostgresUrl(): string | null {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL_UNPOOLED,
  ];
  for (const val of candidates) {
    const trimmed = val?.trim();
    if (trimmed) return trimmed;
  }
  return null;
}

function sanitizePostgresUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    u.searchParams.delete('channel_binding');
    return u.toString();
  } catch {
    return rawUrl;
  }
}

export function getDbMode(): DbMode {
  if (resolvePostgresUrl()) return 'postgres';
  return process.env.VERCEL === '1' ? 'pglite_memory' : 'pglite_disk';
}

function splitSqlStatements(ddl: string): string[] {
  return ddl
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

async function initDatabase(): Promise<AppDatabase> {
  const databaseUrl = resolvePostgresUrl();

  if (databaseUrl) {
    const isLocal =
      databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
    const cleanUrl = sanitizePostgresUrl(databaseUrl);
    const pool = new Pool({
      connectionString: cleanUrl,
      max: 5,
      idleTimeoutMillis: 10000,
      ssl: isLocal ? undefined : { rejectUnauthorized: false },
    });
    const db = drizzlePg(pool, { schema });

    let isReady = false;
    try {
      const check = await pool.query(`
        SELECT
          to_regclass('clinicas.proposals') IS NOT NULL AS has_proposals,
          to_regclass('clinicas.whatsapp_dispatch_logs') IS NOT NULL AS has_wa_logs,
          to_regclass('clinicas.reviews') IS NOT NULL AS has_reviews,
          to_regclass('clinicas.plans') IS NOT NULL AS has_plans,
          (SELECT count(*)::int FROM clinicas.plans) AS plans_count,
          (
            SELECT count(*)::int FROM clinicas.plans
            WHERE (id = 'essencial' AND price_cents = 9990)
               OR (id = 'profissional' AND price_cents = 19990)
               OR (id = 'multi' AND price_cents = 23990)
          ) AS prices_synced
      `);
      const row = check.rows[0] as
        | {
            has_proposals?: boolean;
            has_wa_logs?: boolean;
            has_reviews?: boolean;
            has_plans?: boolean;
            plans_count?: number;
            prices_synced?: number;
          }
        | undefined;
      isReady = Boolean(
        row?.has_proposals &&
          row?.has_wa_logs &&
          row?.has_reviews &&
          row?.has_plans &&
          (row?.plans_count ?? 0) > 0 &&
          (row?.prices_synced ?? 0) === 3
      );
    } catch {
      isReady = false;
    }

    if (!isReady) {
      const statements = splitSqlStatements(INIT_DDL);
      for (const stmt of statements) {
        await pool.query(stmt);
      }
      await runSeed(db);
    }

    g.__clinicaVendeDb!.mode = 'postgres';
    g.__clinicaVendeDb!.db = db;
    return db;
  }

  // Fallback local sem DATABASE_URL: PGlite embutido (suporta CREATE SCHEMA clinicas!)
  const [{ PGlite }, { drizzle: drizzlePglite }] = await Promise.all([
    import('@electric-sql/pglite'),
    import('drizzle-orm/pglite'),
  ]);

  let client: InstanceType<typeof PGlite>;
  if (process.env.VERCEL === '1') {
    client = new PGlite();
    g.__clinicaVendeDb!.mode = 'pglite_memory';
  } else {
    const dataDir = path.join(process.cwd(), '.local-pgdata');
    fs.mkdirSync(dataDir, { recursive: true });
    client = new PGlite(dataDir);
    g.__clinicaVendeDb!.mode = 'pglite_disk';
  }

  await client.waitReady;
  await client.exec(INIT_DDL);
  const db = drizzlePglite(client, { schema }) as unknown as AppDatabase;
  await runSeed(db);
  g.__clinicaVendeDb!.db = db;
  return db;
}

export async function getDb(): Promise<AppDatabase> {
  if (g.__clinicaVendeDb?.db) {
    return g.__clinicaVendeDb.db;
  }
  if (!g.__clinicaVendeDb!.initPromise) {
    g.__clinicaVendeDb!.initPromise = initDatabase().catch((err) => {
      g.__clinicaVendeDb!.initPromise = undefined;
      throw err;
    });
  }
  return g.__clinicaVendeDb!.initPromise;
}

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.js';

export type Schema = typeof schema;
/** Driver-agnostic Drizzle handle: node-postgres in production, PGlite locally and in tests. */
export type Db = PgDatabase<PgQueryResultHKT, Schema>;

export interface DbHandle {
  db: Db;
  driver: 'postgres' | 'pglite';
  close: () => Promise<void>;
}

const here = path.dirname(fileURLToPath(import.meta.url));
/** drizzle/ lives next to src/ and dist/ in apps/api. */
export const migrationsFolder = path.resolve(here, '../../drizzle');

/**
 * DATABASE_URL set → real PostgreSQL (Neon / Railway / Supabase).
 * DATABASE_URL unset → embedded PGlite (actual Postgres compiled to WASM), so the
 * project runs with `npm install && npm run dev` and no Docker.
 * `pgliteDir` = 'memory://' gives each test a throwaway database.
 */
export async function connect(options: { databaseUrl?: string; pgliteDir?: string } = {}): Promise<DbHandle> {
  if (options.databaseUrl) {
    const { default: pg } = await import('pg');
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const { migrate } = await import('drizzle-orm/node-postgres/migrator');
    const needsSsl = !/localhost|127\.0\.0\.1/.test(options.databaseUrl) && !options.databaseUrl.includes('sslmode=disable');
    const pool = new pg.Pool({
      connectionString: options.databaseUrl,
      max: 10,
      ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    });
    const db = drizzle(pool, { schema, casing: 'snake_case' });
    await migrate(db, { migrationsFolder });
    return { db: db as unknown as Db, driver: 'postgres', close: () => pool.end() };
  }

  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const client = new PGlite(options.pgliteDir ?? path.resolve(here, '../../.pglite'));
  const db = drizzle(client, { schema, casing: 'snake_case' });
  await migrate(db, { migrationsFolder });
  return { db: db as unknown as Db, driver: 'pglite', close: () => client.close() };
}

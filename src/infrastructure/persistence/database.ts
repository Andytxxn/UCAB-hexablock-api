import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePostgres } from 'drizzle-orm/node-postgres';
import { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { Pool } from 'pg';
import * as schema from './schema';

/** Any Drizzle PostgreSQL database (node-postgres or PGlite) built over this project's schema. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DatabaseConnection {
  db: Database;
  close(): Promise<void>;
}

/** PGlite without `dataDir` lives in memory and disappears on close. */
export type DatabaseSettings =
  { kind: 'postgres'; url: string } | { kind: 'pglite'; dataDir?: string };

// Same relative path from src/ (ts-jest) and from dist/ (nest build): both sit one level below the root.
const MIGRATIONS_FOLDER = join(__dirname, '..', '..', '..', 'drizzle');

export async function connectDatabase(settings: DatabaseSettings): Promise<DatabaseConnection> {
  if (settings.kind === 'postgres') {
    // PostgreSQL is migrated explicitly with `npm run db:migrate`, never on start-up.
    const pool = new Pool({ connectionString: settings.url });
    return { db: drizzlePostgres({ client: pool, schema }), close: () => pool.end() };
  }

  // PGlite creates only the last folder of dataDir, so a fresh checkout without .data/ would fail.
  if (settings.dataDir) {
    await mkdir(settings.dataDir, { recursive: true });
  }

  // PGlite is a local, single-user database: migrating on start-up keeps it current with no setup.
  const client = new PGlite(settings.dataDir);
  const db = drizzlePglite({ client, schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { db, close: () => client.close() };
}

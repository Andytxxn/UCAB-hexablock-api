import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePostgres } from 'drizzle-orm/node-postgres';
import { migrate as migratePostgres } from 'drizzle-orm/node-postgres/migrator';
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
    // PostgreSQL is migrated explicitly (migrateDatabase, `npm run db:migrate:prod`), never on start-up.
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

/**
 * Applies the pending migrations of `drizzle/` to the given database and closes the connection.
 * Idempotent. Uses drizzle-orm's migrators, a production dependency, so a deployment can migrate
 * after `npm prune --omit=dev` removed drizzle-kit.
 */
export async function migrateDatabase(settings: DatabaseSettings): Promise<void> {
  if (settings.kind === 'pglite') {
    // connectDatabase already migrates PGlite on connect.
    const connection = await connectDatabase(settings);
    return connection.close();
  }

  const pool = new Pool({ connectionString: settings.url });
  try {
    await migratePostgres(drizzlePostgres({ client: pool }), {
      migrationsFolder: MIGRATIONS_FOLDER,
    });
  } finally {
    await pool.end();
  }
}

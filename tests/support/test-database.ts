import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle, PgliteDatabase } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from '../../src/infrastructure/persistence/schema';

export interface TestDatabase {
  db: PgliteDatabase<typeof schema>;
  close(): Promise<void>;
}

/** A fresh in-memory PGlite with every migration applied. One per test keeps tests independent. */
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: join(__dirname, '..', '..', 'drizzle') });
  return { db, close: () => client.close() };
}

import { DatabaseSettings } from '../infrastructure/persistence/database';

const DEFAULT_PGLITE_DIR = './.data/pglite';

/**
 * Production sets DATABASE_URL and gets PostgreSQL. Without it, development falls back to a PGlite
 * database stored in a git-ignored local folder.
 */
export function readDatabaseSettings(env: Record<string, string | undefined>): DatabaseSettings {
  if (env.DATABASE_URL) return { kind: 'postgres', url: env.DATABASE_URL };
  return { kind: 'pglite', dataDir: env.PGLITE_DATA_DIR || DEFAULT_PGLITE_DIR };
}

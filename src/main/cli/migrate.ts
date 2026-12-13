import { existsSync } from 'node:fs';
import { migrateDatabase } from '../../infrastructure/persistence/database';
import { readDatabaseSettings } from '../database-settings';

/**
 * Composition root of `npm run db:migrate:prod`: applies the pending migrations to the configured
 * database (DATABASE_URL, or the PGlite folder) with production dependencies only. Deployments run
 * it before the API starts; development keeps using `npm run db:migrate` (drizzle-kit).
 */
async function main(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  await migrateDatabase(readDatabaseSettings(process.env));
  console.log('Database migrations applied.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

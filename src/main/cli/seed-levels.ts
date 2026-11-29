import { existsSync } from 'node:fs';
import { SaveLevelUseCase } from '../../application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../infrastructure/games/configured-game-catalog';
import { connectDatabase } from '../../infrastructure/persistence/database';
import { DrizzleLevelRepository } from '../../infrastructure/persistence/drizzle-level.repository';
import { readDatabaseSettings } from '../database-settings';
import { REGISTERED_GAMES } from '../games';
import { assertNotProduction, DEVELOPMENT_LEVELS, seedLevels } from '../seeds/levels';

/**
 * Composition root of `npm run db:seed`: stores the example levels in the development database.
 * Trusted code, so the save use case runs without the authorization aspects.
 */
async function main(): Promise<void> {
  if (existsSync('.env')) process.loadEnvFile('.env');
  assertNotProduction(process.env);

  const connection = await connectDatabase(readDatabaseSettings(process.env));
  try {
    const saveLevel = new SaveLevelUseCase(
      new ConfiguredGameCatalog(REGISTERED_GAMES),
      new DrizzleLevelRepository(connection.db),
    );
    const outcomes = await seedLevels(saveLevel, DEVELOPMENT_LEVELS);
    const created = outcomes.filter((outcome) => outcome === 'created').length;
    console.log(`Seeded ${outcomes.length} levels: ${created} created, the rest replaced.`);
  } finally {
    await connection.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

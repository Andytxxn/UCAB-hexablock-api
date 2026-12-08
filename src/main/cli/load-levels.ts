import { existsSync } from 'node:fs';
import { GetLevelUseCase } from '../../application/use-cases/get-level.use-case';
import { SaveLevelUseCase } from '../../application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../infrastructure/games/configured-game-catalog';
import { readLevelFiles } from '../../infrastructure/levels/level-files';
import { connectDatabase } from '../../infrastructure/persistence/database';
import { DrizzleLevelRepository } from '../../infrastructure/persistence/drizzle-level.repository';
import { readDatabaseSettings } from '../database-settings';
import { REGISTERED_GAMES } from '../games';
import { loadLevels, OFFICIAL_LEVELS_FOLDER, parseLoadLevelsArgs } from '../levels/load-levels';

/**
 * Composition root of `npm run db:levels [-- --overwrite]`: stores the official levels of `levels/`
 * in the configured database. Safe in production and on every deployment: it only adds missing
 * levels unless `--overwrite` is given, and never deletes any. Trusted code, so the use cases run
 * without the authorization aspects.
 */
async function main(): Promise<void> {
  const options = parseLoadLevelsArgs(process.argv.slice(2));
  if (existsSync('.env')) process.loadEnvFile('.env');

  const levels = await readLevelFiles(OFFICIAL_LEVELS_FOLDER);
  const connection = await connectDatabase(readDatabaseSettings(process.env));
  try {
    const games = new ConfiguredGameCatalog(REGISTERED_GAMES);
    const repository = new DrizzleLevelRepository(connection.db);
    const outcomes = await loadLevels(
      {
        getLevel: new GetLevelUseCase(games, repository),
        saveLevel: new SaveLevelUseCase(games, repository),
      },
      levels,
      options,
    );
    const count = (outcome: string) => outcomes.filter((o) => o === outcome).length;
    console.log(
      `Loaded ${outcomes.length} official levels: ${count('created')} created, ` +
        `${count('replaced')} replaced, ${count('skipped')} already present.`,
    );
  } finally {
    await connection.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

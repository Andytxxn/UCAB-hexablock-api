import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { GetLevelUseCase } from '../../src/application/use-cases/get-level.use-case';
import { SaveLevelUseCase } from '../../src/application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';
import { readLevelFiles } from '../../src/infrastructure/levels/level-files';
import { DrizzleLevelRepository } from '../../src/infrastructure/persistence/drizzle-level.repository';
import { REGISTERED_GAMES } from '../../src/main/games';
import { loadLevels, OFFICIAL_LEVELS_FOLDER } from '../../src/main/levels/load-levels';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

// Booting Nest and migrating PGlite add up to a few seconds per test.
jest.setTimeout(60_000);

/**
 * What the client must receive for each file, built from the raw JSON and not through the code
 * under test: the id is derived from the game and the number, and every field but `id`, `number`
 * and `difficulty` is the level's `data`.
 */
const expectedLevels = (gameId: string) =>
  readdirSync(join(OFFICIAL_LEVELS_FOLDER, gameId))
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const file = JSON.parse(readFileSync(join(OFFICIAL_LEVELS_FOLDER, gameId, name), 'utf8')) as {
        id: string;
        number: number;
        difficulty: string;
      };
      const { id: _id, number, difficulty, ...data } = file;
      return { id: `${gameId}-${number}`, gameId, number, difficulty, data };
    });

describe('Official levels over HTTP (e2e)', () => {
  let database: TestDatabase;
  let app: INestApplication<App>;

  beforeEach(async () => {
    database = await createTestDatabase();
    const games = new ConfiguredGameCatalog(REGISTERED_GAMES);
    const repository = new DrizzleLevelRepository(database.db);
    await loadLevels(
      {
        getLevel: new GetLevelUseCase(games, repository),
        saveLevel: new SaveLevelUseCase(games, repository),
      },
      await readLevelFiles(OFFICIAL_LEVELS_FOLDER),
      { overwrite: false },
    );
    app = await startTestApp(database);
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  it.each([
    ['hexa-fit', 15],
    ['hexa-sort', 10],
  ])(
    'should_return_every_level_with_data_equal_to_its_file_when_listing_%s_levels',
    async (gameId, count) => {
      // Arrange
      const expected = expectedLevels(gameId);

      // Act
      const response = await request(app.getHttpServer()).get(`/games/${gameId}/levels`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(count);
      expect(response.body).toEqual(expected);
    },
  );
});

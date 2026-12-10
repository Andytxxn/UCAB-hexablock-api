import { resolve } from 'node:path';

import { INestApplication } from '@nestjs/common';
import { Verifier } from '@pact-foundation/pact';
import { sql } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types';

import { SaveLevelInput } from '../../src/application/ports/in/levels.port';
import { GetLevelUseCase } from '../../src/application/use-cases/get-level.use-case';
import { SaveLevelUseCase } from '../../src/application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';
import { readLevelFiles } from '../../src/infrastructure/levels/level-files';
import { DrizzleLevelRepository } from '../../src/infrastructure/persistence/drizzle-level.repository';
import { REGISTERED_GAMES } from '../../src/main/games';
import { loadLevels, OFFICIAL_LEVELS_FOLDER } from '../../src/main/levels/load-levels';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';
import { startTestApp } from '../support/test-app';

/*
 * Provider side of the contract with the game client (TST-09). The game publishes one interaction per call
 * it makes (UCAB-hexablock-game, tests/contract/api.pact.test.ts); its pact file is copied to
 * tests/contract/pacts/. Pact replays every request against the real app, listening on a local port over
 * PGlite in memory, and checks each answer against what the game relies on.
 *
 * Before each interaction the database is emptied, then the states the interaction names are set up
 * through the API itself: registering, syncing and loading the official levels.
 */
const PACT = resolve(__dirname, 'pacts/hexablock-game-hexablock-api.json');

// Booting Nest, hashing with real argon2 and replaying 14 interactions take a few seconds.
jest.setTimeout(120_000);

const ANA = { username: 'ana', email: 'ana@example.com', password: 'correct horse battery' };

describe('Contract with the game client: every call the app makes (TST-09)', () => {
  let database: TestDatabase;
  let app: INestApplication<App>;
  let officialLevels: SaveLevelInput[];
  /** The token of the signed-in player of the interaction being replayed; empty when nobody is. */
  let token = '';

  beforeAll(async () => {
    process.env.JWT_SECRET ??= 'contract-test-secret-that-is-long-enough-for-hs256';
    officialLevels = await readLevelFiles(OFFICIAL_LEVELS_FOLDER);
    database = await createTestDatabase();
    app = await startTestApp(database);
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    await app.close();
    await database.close();
  });

  const emptyTheDatabase = async () => {
    token = '';
    await database.db.execute(
      sql`TRUNCATE users, player_progress, level_records, level_definitions CASCADE`,
    );
  };

  /** Registers an account and gives its token. */
  const register = async (account: typeof ANA): Promise<string> => {
    const response = await request(app.getHttpServer()).post('/auth/register').send(account);
    return (response.body as { token: string }).token;
  };

  /** Another player, not the one of the interaction, with this progress in the game. */
  const aPlayerSynced = async (gameId: string, progress: object) => {
    const other = await register({
      username: 'luis',
      email: 'luis@example.com',
      password: 'another strong password',
    });
    await request(app.getHttpServer())
      .put(`/games/${gameId}/progress`)
      .set('Authorization', `Bearer ${other}`)
      .send(progress);
  };

  /** The official levels of one game, loaded as `npm run db:seed` loads them. */
  const loadTheOfficialLevelsOf = async (gameId: string) => {
    const games = new ConfiguredGameCatalog(REGISTERED_GAMES);
    const levels = new DrizzleLevelRepository(database.db);
    await loadLevels(
      {
        getLevel: new GetLevelUseCase(games, levels),
        saveLevel: new SaveLevelUseCase(games, levels),
      },
      officialLevels.filter((level) => level.gameId === gameId),
      { overwrite: false },
    );
  };

  it('should_answer_as_the_game_client_expects_when_every_interaction_of_its_contract_is_replayed', async () => {
    // Arrange
    const verifier = new Verifier({
      provider: 'hexablock-api',
      providerBaseUrl: await app.getUrl(),
      pactUrls: [PACT],
      logLevel: 'warn',
      beforeEach: emptyTheDatabase,
      stateHandlers: {
        'no account uses the email ana@example.com or the username ana': async () => {},
        'an account with the email ana@example.com exists': async () => {
          await register(ANA);
        },
        'an account with the email ana@example.com and the password "correct horse battery" exists':
          async () => {
            await register(ANA);
          },
        'the player is signed in': async () => {
          token = await register(ANA);
        },
        'hexa-lines has ranked players': () =>
          aPlayerSynced('hexa-lines', { highScore: 1500, records: [] }),
        'level 1 of hexa-fit has ranked players': () =>
          aPlayerSynced('hexa-fit', {
            highScore: 0,
            records: [{ number: 1, stars: 3, bestScore: 3600, completed: true }],
          }),
        'hexa-fit has levels': () => loadTheOfficialLevelsOf('hexa-fit'),
        'hexa-sort has levels': () => loadTheOfficialLevelsOf('hexa-sort'),
        'hexa-sort has no levels yet': async () => {},
      },
      // The contract holds an example token; a request that carries one gets the token of the player the
      // state signed in. A request without a token is replayed without one.
      requestFilter: (req, _res, next) => {
        if (req.headers.authorization) req.headers.authorization = `Bearer ${token}`;
        next();
      },
    });

    // Act
    const verifying = verifier.verifyProvider();

    // Assert
    await expect(verifying).resolves.toBeDefined();
  });
});

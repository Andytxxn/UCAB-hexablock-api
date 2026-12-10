import { Actor } from '../../src/application/ports/in/actor';
import { GetProgressUseCase } from '../../src/application/use-cases/get-progress.use-case';
import { SyncProgressUseCase } from '../../src/application/use-cases/sync-progress.use-case';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle-progress.repository';
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle-user.repository';
import { REGISTERED_GAMES } from '../../src/main/games';
import { progressView } from '../support/doubles/progress.fixture';
import { buildUser } from '../support/doubles/user.fixture';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const ANA: Actor = { userId: '00000000-0000-4000-8000-000000000001', role: 'player' };

describe('Progress use cases over the real repositories', () => {
  let database: TestDatabase;
  let sync: SyncProgressUseCase;
  let get: GetProgressUseCase;

  beforeEach(async () => {
    database = await createTestDatabase();
    await new DrizzleUserRepository(database.db).save(buildUser({ id: ANA.userId }));
    const games = new ConfiguredGameCatalog(REGISTERED_GAMES);
    const progress = new DrizzleProgressRepository(database.db);
    sync = new SyncProgressUseCase(games, progress);
    get = new GetProgressUseCase(games, progress);
  });

  afterEach(async () => {
    await database.close();
  });

  it.each(REGISTERED_GAMES.map((game) => game.id))(
    'should_load_the_merged_progress_when_%s_was_synced_twice',
    async (gameId) => {
      // Arrange
      await sync.execute({
        actor: ANA,
        input: {
          gameId,
          progress: {
            highScore: 300,
            records: [{ number: 1, stars: 3, bestScore: 100, completed: false }],
          },
        },
      });
      await sync.execute({
        actor: ANA,
        input: {
          gameId,
          progress: {
            highScore: 200,
            records: [
              { number: 1, stars: 1, bestScore: 250, completed: true },
              { number: 2, stars: 0, bestScore: 10, completed: false },
            ],
          },
        },
      });

      // Act
      const loaded = await get.execute({ actor: ANA, input: { gameId } });

      // Assert
      expect(progressView(loaded)).toEqual({
        gameId,
        highScore: 300,
        records: [
          { number: 1, stars: 3, bestScore: 250, completed: true },
          { number: 2, stars: 0, bestScore: 10, completed: false },
        ],
      });
    },
  );
});

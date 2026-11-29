import { SaveLevelUseCase } from '../../src/application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';
import { DrizzleLevelRepository } from '../../src/infrastructure/persistence/drizzle-level.repository';
import { toGameId } from '../../src/domain/progress/game-id';
import { REGISTERED_GAMES } from '../../src/main/games';
import { DEVELOPMENT_LEVELS, seedLevels } from '../../src/main/seeds/levels';
import { createTestDatabase, TestDatabase } from '../support/test-database';

describe('development level seed', () => {
  let database: TestDatabase;
  let repository: DrizzleLevelRepository;
  let saveLevel: SaveLevelUseCase;

  beforeEach(async () => {
    database = await createTestDatabase();
    repository = new DrizzleLevelRepository(database.db);
    saveLevel = new SaveLevelUseCase(new ConfiguredGameCatalog(REGISTERED_GAMES), repository);
  });

  afterEach(async () => {
    await database.close();
  });

  const storedIds = async () => {
    const fit = await repository.findAll(toGameId('hexa-fit'));
    const sort = await repository.findAll(toGameId('hexa-sort'));
    return [...fit, ...sort].map((level) => level.id);
  };

  it('should_store_example_levels_for_every_level_based_game_when_the_database_is_empty', async () => {
    // Arrange
    const levels = DEVELOPMENT_LEVELS;

    // Act
    await seedLevels(saveLevel, levels);

    // Assert
    expect(await storedIds()).toEqual([
      'hexa-fit-1',
      'hexa-fit-2',
      'hexa-fit-3',
      'hexa-sort-1',
      'hexa-sort-2',
      'hexa-sort-3',
    ]);
  });

  it('should_leave_the_same_levels_when_it_runs_twice', async () => {
    // Arrange
    await seedLevels(saveLevel, DEVELOPMENT_LEVELS);

    // Act
    const outcomes = await seedLevels(saveLevel, DEVELOPMENT_LEVELS);

    // Assert
    expect(outcomes.every((outcome) => outcome === 'replaced')).toBe(true);
    expect(await storedIds()).toHaveLength(DEVELOPMENT_LEVELS.length);
  });
});

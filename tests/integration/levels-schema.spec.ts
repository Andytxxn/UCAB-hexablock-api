import { levelDefinitions } from '../../src/infrastructure/persistence/schema';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const UNIQUE_VIOLATION = '23505';
const CHECK_VIOLATION = '23514';
const INVALID_ENUM_VALUE = '22P02';

type LevelRow = typeof levelDefinitions.$inferInsert;

function level(overrides: Partial<LevelRow> = {}): LevelRow {
  return {
    id: 'hexa-fit-1',
    gameId: 'hexa-fit',
    number: 1,
    difficulty: 'easy',
    data: { goals: 3 },
    ...overrides,
  };
}

describe('level_definitions table', () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createTestDatabase();
  });

  afterEach(async () => {
    await database.close();
  });

  const insert = (row: LevelRow) => database.db.insert(levelDefinitions).values(row);

  it('should_store_the_same_number_in_two_games_when_games_differ', async () => {
    // Arrange
    await insert(level());

    // Act
    await insert(level({ id: 'hexa-sort-1', gameId: 'hexa-sort' }));

    // Assert
    const rows = await database.db.select().from(levelDefinitions);
    expect(rows.map((r) => r.id).sort()).toEqual(['hexa-fit-1', 'hexa-sort-1']);
  });

  it('should_reject_a_second_level_when_game_and_number_are_repeated', async () => {
    // Arrange
    await insert(level());

    // Act
    const second = insert(level({ id: 'another-id' }));

    // Assert
    await expect(second).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it('should_reject_the_level_when_number_is_below_1', async () => {
    // Arrange
    const invalid = level({ number: 0 });

    // Act
    const execution = insert(invalid);

    // Assert
    await expect(execution).rejects.toMatchObject({ cause: { code: CHECK_VIOLATION } });
  });

  it('should_reject_the_level_when_difficulty_is_unknown', async () => {
    // Arrange
    const invalid = level({ difficulty: 'extreme' as LevelRow['difficulty'] });

    // Act
    const execution = insert(invalid);

    // Assert
    await expect(execution).rejects.toMatchObject({ cause: { code: INVALID_ENUM_VALUE } });
  });
});

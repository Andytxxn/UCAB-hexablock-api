import { levelRecords, playerProgress, users } from '../../src/infrastructure/persistence/schema';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const UNIQUE_VIOLATION = '23505';
const FOREIGN_KEY_VIOLATION = '23503';
const CHECK_VIOLATION = '23514';
const USER_ID = '00000000-0000-4000-8000-000000000001';

type RecordRow = typeof levelRecords.$inferInsert;

function record(overrides: Partial<RecordRow> = {}): RecordRow {
  return {
    userId: USER_ID,
    gameId: 'hexa-fit',
    levelNumber: 1,
    stars: 2,
    bestScore: 500,
    completed: true,
    ...overrides,
  };
}

describe('progress tables', () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createTestDatabase();
    await database.db.insert(users).values({
      id: USER_ID,
      username: 'hexa',
      email: 'hexa@example.com',
      passwordHash: '$argon2id$fake',
    });
  });

  afterEach(async () => {
    await database.close();
  });

  const insertProgress = (gameId = 'hexa-fit', userId = USER_ID) =>
    database.db.insert(playerProgress).values({ userId, gameId, highScore: 0 });

  it('should_store_one_progress_per_game_when_user_plays_two_games', async () => {
    // Arrange
    await insertProgress('hexa-fit');

    // Act
    await insertProgress('hexa-sort');

    // Assert
    const rows = await database.db.select().from(playerProgress);
    expect(rows.map((r) => r.gameId).sort()).toEqual(['hexa-fit', 'hexa-sort']);
  });

  it('should_reject_second_progress_when_user_and_game_are_repeated', async () => {
    // Arrange
    await insertProgress();

    // Act
    const insert = insertProgress();

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it('should_reject_progress_when_user_does_not_exist', async () => {
    // Arrange
    const unknownUser = '00000000-0000-4000-8000-000000000999';

    // Act
    const insert = insertProgress('hexa-fit', unknownUser);

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: FOREIGN_KEY_VIOLATION } });
  });

  it('should_reject_negative_high_score_when_progress_is_stored', async () => {
    // Arrange
    const invalid = { userId: USER_ID, gameId: 'hexa-fit', highScore: -1 };

    // Act
    const insert = database.db.insert(playerProgress).values(invalid);

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: CHECK_VIOLATION } });
  });

  it('should_reject_level_record_when_its_progress_does_not_exist', async () => {
    // Arrange
    const orphan = record();

    // Act
    const insert = database.db.insert(levelRecords).values(orphan);

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: FOREIGN_KEY_VIOLATION } });
  });

  it('should_reject_second_record_when_level_is_repeated', async () => {
    // Arrange
    await insertProgress();
    await database.db.insert(levelRecords).values(record());

    // Act
    const insert = database.db.insert(levelRecords).values(record({ stars: 3 }));

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it.each([
    ['stars below 0', { stars: -1 }],
    ['stars above 3', { stars: 4 }],
    ['negative best score', { bestScore: -1 }],
    ['level number 0', { levelNumber: 0 }],
  ])('should_reject_level_record_when_%s', async (_condition, overrides) => {
    // Arrange
    await insertProgress();

    // Act
    const insert = database.db.insert(levelRecords).values(record(overrides));

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: CHECK_VIOLATION } });
  });
});

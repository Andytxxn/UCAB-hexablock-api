import { sql } from 'drizzle-orm';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

interface IndexRow {
  indexname: string;
  indexdef: string;
}

// Each leaderboard query filters by game (and level) and reads the best scores first: these indexes
// let PostgreSQL walk the top of one ranking instead of scanning and sorting the whole table.
describe('leaderboard indexes', () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createTestDatabase();
  });

  afterEach(async () => {
    await database.close();
  });

  const indexDefinition = async (name: string): Promise<string | undefined> => {
    const result = await database.db.execute(
      sql`select indexname, indexdef from pg_indexes where indexname = ${name}`,
    );
    return (result as unknown as { rows: IndexRow[] }).rows[0]?.indexdef;
  };

  it.each([
    [
      'player_progress_game_high_score_idx',
      'player_progress',
      '(game_id, high_score DESC NULLS LAST)',
    ],
    [
      'level_records_game_level_best_score_idx',
      'level_records',
      '(game_id, level_number, best_score DESC NULLS LAST)',
    ],
  ])('should_index_the_ranking_columns_when_%s_is_migrated', async (name, table, columns) => {
    // Arrange
    const expectedTable = `ON public.${table}`;

    // Act
    const definition = await indexDefinition(name);

    // Assert
    expect(definition).toContain(expectedTable);
    expect(definition).toContain(columns);
  });
});

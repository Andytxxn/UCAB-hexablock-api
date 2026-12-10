import { ScoreCriterion } from '../../src/application/ports/out/leaderboard-query.port';
import { GameId, toGameId } from '../../src/domain/progress/game-id';
import { LevelRecord } from '../../src/domain/progress/level-record';
import { PlayerProgress } from '../../src/domain/progress/player-progress';
import { DrizzleLeaderboardQuery } from '../../src/infrastructure/persistence/drizzle-leaderboard.query';
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle-progress.repository';
import { users } from '../../src/infrastructure/persistence/schema';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const LINES = toGameId('hexa-lines');
const MERGE = toGameId('hexa-merge');
const FIT = toGameId('hexa-fit');
const SORT = toGameId('hexa-sort');

const highScore = (gameId: GameId): ScoreCriterion => ({ kind: 'high-score', gameId });
const level = (gameId: GameId, number: number): ScoreCriterion => ({
  kind: 'level',
  gameId,
  level: number,
});
const levelTotal = (gameId: GameId): ScoreCriterion => ({ kind: 'level-total', gameId });

describe('Rankings read from the database', () => {
  let database: TestDatabase;
  let progress: DrizzleProgressRepository;
  let query: DrizzleLeaderboardQuery;
  let players: number;

  beforeEach(async () => {
    database = await createTestDatabase();
    progress = new DrizzleProgressRepository(database.db);
    query = new DrizzleLeaderboardQuery(database.db);
    players = 0;
  });

  afterEach(async () => {
    await database.close();
  });

  /** Registers a player and stores its progress in one game. */
  const play = async (
    username: string,
    gameId: GameId,
    score: { highScore?: number; bestScores?: number[] },
  ): Promise<void> => {
    players += 1;
    const userId = `00000000-0000-4000-8000-${String(players).padStart(12, '0')}`;
    await database.db.insert(users).values({
      id: userId,
      username,
      email: `${username.toLowerCase()}@example.com`,
      passwordHash: '$argon2id$fake',
    });
    const stored = PlayerProgress.create({
      gameId,
      highScore: score.highScore ?? 0,
      records: (score.bestScores ?? []).map((bestScore, i) =>
        LevelRecord.create({ number: i + 1, stars: 1, bestScore, completed: true }),
      ),
    });
    await progress.update(userId, gameId, () => stored);
  };

  describe('high score', () => {
    it('should_list_players_by_descending_high_score_when_game_is_ranked', async () => {
      // Arrange
      await play('ana', LINES, { highScore: 300 });
      await play('bob', LINES, { highScore: 900 });
      await play('eve', LINES, { highScore: 500 });

      // Act
      const scores = await query.topScores(highScore(LINES), 10);

      // Assert
      expect(scores).toEqual([
        { username: 'bob', score: 900 },
        { username: 'eve', score: 500 },
        { username: 'ana', score: 300 },
      ]);
    });

    it('should_order_tied_players_by_username_ignoring_case_when_scores_tie', async () => {
      // Arrange
      await play('zoe', LINES, { highScore: 500 });
      await play('Bob', LINES, { highScore: 500 });
      await play('ana', LINES, { highScore: 500 });
      await play('a_b', LINES, { highScore: 500 });

      // Act
      const scores = await query.topScores(highScore(LINES), 10);

      // Assert
      expect(scores.map((s) => s.username)).toEqual(['a_b', 'ana', 'Bob', 'zoe']);
    });

    it('should_leave_out_players_with_zero_or_another_game_when_game_is_ranked', async () => {
      // Arrange
      await play('ana', LINES, { highScore: 300 });
      await play('bob', LINES, { highScore: 0 });
      await play('eve', MERGE, { highScore: 900 });

      // Act
      const scores = await query.topScores(highScore(LINES), 10);

      // Assert
      expect(scores).toEqual([{ username: 'ana', score: 300 }]);
    });

    it('should_return_only_the_best_players_when_limit_is_smaller_than_the_ranking', async () => {
      // Arrange
      await play('ana', LINES, { highScore: 300 });
      await play('bob', LINES, { highScore: 900 });
      await play('eve', LINES, { highScore: 500 });

      // Act
      const scores = await query.topScores(highScore(LINES), 2);

      // Assert
      expect(scores.map((s) => s.username)).toEqual(['bob', 'eve']);
    });
  });

  describe('level', () => {
    it('should_list_players_by_their_best_score_on_that_level_when_level_is_ranked', async () => {
      // Arrange
      await play('ana', FIT, { bestScores: [900, 200] });
      await play('bob', FIT, { bestScores: [100, 700] });

      // Act
      const scores = await query.topScores(level(FIT, 2), 10);

      // Assert
      expect(scores).toEqual([
        { username: 'bob', score: 700 },
        { username: 'ana', score: 200 },
      ]);
    });

    it('should_leave_out_players_with_zero_without_the_level_or_in_another_game_when_level_is_ranked', async () => {
      // Arrange
      await play('ana', FIT, { bestScores: [100, 400] });
      await play('bob', FIT, { bestScores: [100, 0] });
      await play('eve', FIT, { bestScores: [100] });
      await play('joe', SORT, { bestScores: [100, 900] });

      // Act
      const scores = await query.topScores(level(FIT, 2), 10);

      // Assert
      expect(scores).toEqual([{ username: 'ana', score: 400 }]);
    });
  });

  describe('level total', () => {
    it('should_list_players_by_the_sum_of_their_best_scores_when_game_total_is_ranked', async () => {
      // Arrange
      await play('ana', SORT, { bestScores: [100, 700] });
      await play('bob', SORT, { bestScores: [900, 200, 50] });

      // Act
      const scores = await query.topScores(levelTotal(SORT), 10);

      // Assert
      expect(scores).toEqual([
        { username: 'bob', score: 1150 },
        { username: 'ana', score: 800 },
      ]);
    });

    it('should_leave_out_players_with_zero_total_or_another_game_when_game_total_is_ranked', async () => {
      // Arrange
      await play('ana', SORT, { bestScores: [100] });
      await play('bob', SORT, { bestScores: [0, 0] });
      await play('eve', SORT, { highScore: 900 });
      await play('joe', FIT, { bestScores: [900] });

      // Act
      const scores = await query.topScores(levelTotal(SORT), 10);

      // Assert
      expect(scores).toEqual([{ username: 'ana', score: 100 }]);
    });

    it('should_order_tied_totals_by_username_and_apply_the_limit_when_game_total_is_ranked', async () => {
      // Arrange
      await play('Eve', SORT, { bestScores: [300] });
      await play('bob', SORT, { bestScores: [100, 200] });
      await play('ana', SORT, { bestScores: [50] });

      // Act
      const scores = await query.topScores(levelTotal(SORT), 2);

      // Assert
      expect(scores).toEqual([
        { username: 'bob', score: 300 },
        { username: 'Eve', score: 300 },
      ]);
    });
  });
});

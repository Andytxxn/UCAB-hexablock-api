import { and, eq, gt, sql } from 'drizzle-orm';
import {
  ILeaderboardQuery,
  ScoreCriterion,
} from '../../application/ports/out/leaderboard-query.port';
import { PlayerScore } from '../../domain/leaderboard/ranking';
import { GameId } from '../../domain/progress/game-id';
import { Database } from './database';
import { levelRecords, playerProgress, users } from './schema';

// Same tie order as rankScores: usernames are ASCII, and the "C" collation compares them byte by
// byte, whatever the database's locale, so both sides agree on who comes first.
const BY_USERNAME = sql`lower(${users.username}) collate "C"`;

/**
 * Adapter: implements the ILeaderboardQuery port on Drizzle, for PostgreSQL and PGlite alike. There
 * is no leaderboard table: each ranking is a query over the stored progress. `desc nulls last`
 * matches the order of the leaderboard indexes, so PostgreSQL can read the top of one game or
 * level from the index.
 */
export class DrizzleLeaderboardQuery implements ILeaderboardQuery {
  constructor(private readonly db: Database) {}

  topScores(criterion: ScoreCriterion, limit: number): Promise<PlayerScore[]> {
    switch (criterion.kind) {
      case 'high-score':
        return this.byHighScore(criterion.gameId, limit);
      case 'level':
        return this.byLevel(criterion.gameId, criterion.level, limit);
      case 'level-total':
        return this.byLevelTotal(criterion.gameId, limit);
    }
  }

  private byHighScore(gameId: GameId, limit: number): Promise<PlayerScore[]> {
    return this.db
      .select({ username: users.username, score: playerProgress.highScore })
      .from(playerProgress)
      .innerJoin(users, eq(users.id, playerProgress.userId))
      .where(and(eq(playerProgress.gameId, gameId), gt(playerProgress.highScore, 0)))
      .orderBy(sql`${playerProgress.highScore} desc nulls last`, BY_USERNAME)
      .limit(limit);
  }

  private byLevel(gameId: GameId, level: number, limit: number): Promise<PlayerScore[]> {
    return this.db
      .select({ username: users.username, score: levelRecords.bestScore })
      .from(levelRecords)
      .innerJoin(users, eq(users.id, levelRecords.userId))
      .where(
        and(
          eq(levelRecords.gameId, gameId),
          eq(levelRecords.levelNumber, level),
          gt(levelRecords.bestScore, 0),
        ),
      )
      .orderBy(sql`${levelRecords.bestScore} desc nulls last`, BY_USERNAME)
      .limit(limit);
  }

  private byLevelTotal(gameId: GameId, limit: number): Promise<PlayerScore[]> {
    // sum() of an integer column is a bigint, which the driver returns as a string.
    const total = sql<number>`sum(${levelRecords.bestScore})`.mapWith(Number);
    return this.db
      .select({ username: users.username, score: total })
      .from(levelRecords)
      .innerJoin(users, eq(users.id, levelRecords.userId))
      .where(eq(levelRecords.gameId, gameId))
      .groupBy(users.id, users.username)
      .having(sql`sum(${levelRecords.bestScore}) > 0`)
      .orderBy(sql`${total} desc`, BY_USERNAME)
      .limit(limit);
  }
}

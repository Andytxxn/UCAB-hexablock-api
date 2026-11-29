import { and, eq, sql } from 'drizzle-orm';
import { IProgressRepository } from '../../application/ports/out/progress-repository.port';
import { GameId } from '../../domain/progress/game-id';
import { LevelRecord } from '../../domain/progress/level-record';
import { PlayerProgress } from '../../domain/progress/player-progress';
import { Database } from './database';
import { levelRecords, playerProgress } from './schema';

/** The database itself or an open transaction on it: both run the same queries. */
type Executor = Pick<Database, 'select' | 'insert' | 'update' | 'delete'>;

/** Adapter: implements the IProgressRepository port on Drizzle, for PostgreSQL and PGlite alike. */
export class DrizzleProgressRepository implements IProgressRepository {
  constructor(private readonly db: Database) {}

  async load(userId: string, gameId: GameId): Promise<PlayerProgress> {
    const highScore = await readHighScore(this.db, userId, gameId, false);
    if (highScore === null) return PlayerProgress.empty(gameId);
    return readProgress(this.db, userId, gameId, highScore);
  }

  /**
   * Serialised per (user, game) by a row lock:
   * 1. make sure the progress row exists, so there is always a row to lock, even on the first sync;
   * 2. `SELECT ... FOR UPDATE` it: a concurrent update of the same row waits here until this
   *    transaction commits, and then reads what this one wrote;
   * 3. apply `change` and write the result.
   * The merge rule stays in the domain; the database only provides the mutual exclusion.
   */
  update(
    userId: string,
    gameId: GameId,
    change: (stored: PlayerProgress) => PlayerProgress,
  ): Promise<PlayerProgress> {
    return this.db.transaction(async (tx) => {
      await tx.insert(playerProgress).values({ userId, gameId }).onConflictDoNothing();
      const highScore = (await readHighScore(tx, userId, gameId, true)) ?? 0;
      const next = change(await readProgress(tx, userId, gameId, highScore));
      await writeProgress(tx, userId, gameId, next);
      return next;
    });
  }
}

async function readHighScore(
  db: Executor,
  userId: string,
  gameId: GameId,
  lock: boolean,
): Promise<number | null> {
  const query = db
    .select({ highScore: playerProgress.highScore })
    .from(playerProgress)
    .where(and(eq(playerProgress.userId, userId), eq(playerProgress.gameId, gameId)));
  const [row] = lock ? await query.for('update') : await query;
  return row ? row.highScore : null;
}

async function readProgress(
  db: Executor,
  userId: string,
  gameId: GameId,
  highScore: number,
): Promise<PlayerProgress> {
  const rows = await db
    .select()
    .from(levelRecords)
    .where(and(eq(levelRecords.userId, userId), eq(levelRecords.gameId, gameId)));
  return PlayerProgress.create({
    gameId,
    highScore,
    records: rows.map((r) =>
      LevelRecord.create({
        number: r.levelNumber,
        stars: r.stars,
        bestScore: r.bestScore,
        completed: r.completed,
      }),
    ),
  });
}

/** Stores exactly `progress`: its high score and its records, replacing the previous ones. */
async function writeProgress(
  db: Executor,
  userId: string,
  gameId: GameId,
  progress: PlayerProgress,
): Promise<void> {
  await db
    .update(playerProgress)
    .set({ highScore: progress.highScore, updatedAt: sql`now()` })
    .where(and(eq(playerProgress.userId, userId), eq(playerProgress.gameId, gameId)));
  await db
    .delete(levelRecords)
    .where(and(eq(levelRecords.userId, userId), eq(levelRecords.gameId, gameId)));
  if (progress.records.length === 0) return;
  await db.insert(levelRecords).values(
    progress.records.map((r) => ({
      userId,
      gameId,
      levelNumber: r.number,
      stars: r.stars,
      bestScore: r.bestScore,
      completed: r.completed,
    })),
  );
}

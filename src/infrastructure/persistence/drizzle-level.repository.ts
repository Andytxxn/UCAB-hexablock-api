import { and, asc, eq, sql } from 'drizzle-orm';
import {
  ILevelRepository,
  LevelSaveOutcome,
} from '../../application/ports/out/level-repository.port';
import { LevelDefinition } from '../../domain/levels/level-definition';
import { GameId, toGameId } from '../../domain/progress/game-id';
import { Database } from './database';
import { LevelDefinitionRow, levelDefinitions } from './schema';

/** Adapter: implements the ILevelRepository port on Drizzle, for PostgreSQL and PGlite alike. */
export class DrizzleLevelRepository implements ILevelRepository {
  constructor(private readonly db: Database) {}

  async findAll(gameId: GameId): Promise<readonly LevelDefinition[]> {
    const rows = await this.db
      .select()
      .from(levelDefinitions)
      .where(eq(levelDefinitions.gameId, gameId))
      .orderBy(asc(levelDefinitions.number));
    return rows.map(toDomain);
  }

  async findByNumber(gameId: GameId, number: number): Promise<LevelDefinition | null> {
    const [row] = await this.db
      .select()
      .from(levelDefinitions)
      .where(and(eq(levelDefinitions.gameId, gameId), eq(levelDefinitions.number, number)))
      .limit(1);
    return row ? toDomain(row) : null;
  }

  async save(level: LevelDefinition): Promise<LevelSaveOutcome> {
    const [row] = await this.db
      .insert(levelDefinitions)
      .values({
        id: level.id,
        gameId: level.gameId,
        number: level.number,
        difficulty: level.difficulty,
        data: level.data,
      })
      .onConflictDoUpdate({
        target: [levelDefinitions.gameId, levelDefinitions.number],
        set: { difficulty: level.difficulty, data: level.data, updatedAt: sql`now()` },
      })
      // A freshly inserted row has no deleting transaction, so its system column xmax is 0; a row
      // updated by ON CONFLICT has the id of this transaction. Lets one atomic statement tell the
      // two apart. See https://www.postgresql.org/docs/current/ddl-system-columns.html.
      .returning({ inserted: sql<boolean>`(xmax = 0)` });
    return row?.inserted ? 'created' : 'replaced';
  }
}

function toDomain(row: LevelDefinitionRow): LevelDefinition {
  return LevelDefinition.create({
    gameId: toGameId(row.gameId),
    number: row.number,
    difficulty: row.difficulty,
    data: row.data,
  });
}

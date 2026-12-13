import { LevelDefinition } from '../../../domain/levels/level-definition';
import { GameId } from '../../../domain/progress/game-id';

/** Whether saving a level added a new one or replaced the one with the same game and number. */
export type LevelSaveOutcome = 'created' | 'replaced';

/** The level definitions of every level-based game. One repository for every variant (API-08). */
export interface ILevelRepository {
  /** Every level of the game, sorted by number; empty when it has none. */
  findAll(gameId: GameId): Promise<readonly LevelDefinition[]>;

  findByNumber(gameId: GameId, number: number): Promise<LevelDefinition | null>;

  /** Creates the level or replaces the one with the same game and number, in one atomic step. */
  save(level: LevelDefinition): Promise<LevelSaveOutcome>;
}

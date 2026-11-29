import { GameId } from '../../../domain/progress/game-id';
import { PlayerProgress } from '../../../domain/progress/player-progress';

/** Stores one PlayerProgress per (user, game). */
export interface IProgressRepository {
  /** Returns `PlayerProgress.empty(gameId)` when nothing is stored for that user and game. */
  load(userId: string, gameId: GameId): Promise<PlayerProgress>;

  /**
   * Atomic read-change-write: loads the stored progress (or the empty one), stores what `change`
   * returns and returns it. Two concurrent updates of the same (user, game) run one after the other,
   * so neither works on a stale copy and nothing is lost. `change` must be a pure function.
   */
  update(
    userId: string,
    gameId: GameId,
    change: (stored: PlayerProgress) => PlayerProgress,
  ): Promise<PlayerProgress>;
}

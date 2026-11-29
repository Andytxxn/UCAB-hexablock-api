import { PlayerScore } from '../../../domain/leaderboard/ranking';
import { GameId } from '../../../domain/progress/game-id';

/** Which score a leaderboard ranks. The use case chooses it from the game's configuration. */
export type ScoreCriterion =
  /** Endless games: the player's high score. */
  | { readonly kind: 'high-score'; readonly gameId: GameId }
  /** Level-based games, one level: the player's best score on that level. */
  | { readonly kind: 'level'; readonly gameId: GameId; readonly level: number }
  /** Level-based games, whole game: the sum of the player's best scores over all levels. */
  | { readonly kind: 'level-total'; readonly gameId: GameId };

/** Read side of the rankings, kept apart from IProgressRepository (ISP). */
export interface ILeaderboardQuery {
  /**
   * The best `limit` players by that score: score descending, then username ignoring case (the same
   * order as `rankScores`). Players whose score is 0, or who have no progress in the game, are left
   * out.
   */
  topScores(criterion: ScoreCriterion, limit: number): Promise<PlayerScore[]>;
}

import { LeaderboardEntry } from '../../../domain/leaderboard/ranking';
import { ActorRequest } from './actor';
import { IUseCase } from './use-case';

export interface GetLeaderboardInput {
  /** As received: the use case checks that it names a registered game. */
  readonly gameId: string;
  /** Ranking of one level; only for level-based games. Omitted for the game-wide ranking. */
  readonly level?: number;
  /** How many entries at most; 10 when omitted, from 1 to 100. */
  readonly limit?: number;
}

/** Any signed-in player may read any leaderboard: the actor is required but not used. */
export type IGetLeaderboardUseCase = IUseCase<
  ActorRequest<GetLeaderboardInput>,
  readonly LeaderboardEntry[]
>;

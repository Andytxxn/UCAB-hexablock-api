import { InvalidLeaderboardQueryError } from '../../domain/leaderboard/leaderboard-errors';
import { LeaderboardEntry, rankScores } from '../../domain/leaderboard/ranking';
import { ActorRequest } from '../ports/in/actor';
import { GetLeaderboardInput, IGetLeaderboardUseCase } from '../ports/in/leaderboard.port';
import { IGameCatalog, RegisteredGame } from '../ports/out/game-catalog.port';
import { ILeaderboardQuery, ScoreCriterion } from '../ports/out/leaderboard-query.port';
import { registeredGame } from './registered-game';

export const DEFAULT_LEADERBOARD_LIMIT = 10;
export const MAX_LEADERBOARD_LIMIT = 100;

/**
 * The best players of one game, or of one level of a level-based game. One use case for every
 * variant: which score is ranked depends on the game's `hasLevels` configuration, never on its id.
 * Requiring a signed-in caller is the authorization aspect's job.
 */
export class GetLeaderboardUseCase implements IGetLeaderboardUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly leaderboard: ILeaderboardQuery,
  ) {}

  async execute({ input }: ActorRequest<GetLeaderboardInput>): Promise<LeaderboardEntry[]> {
    const game = await registeredGame(this.games, input.gameId);
    const criterion = criterionFor(game, input.level);
    const limit = checkedLimit(input.limit ?? DEFAULT_LEADERBOARD_LIMIT);
    return rankScores(await this.leaderboard.topScores(criterion, limit));
  }
}

function criterionFor(game: RegisteredGame, level: number | undefined): ScoreCriterion {
  if (level === undefined) {
    return game.hasLevels
      ? { kind: 'level-total', gameId: game.id }
      : { kind: 'high-score', gameId: game.id };
  }
  if (!game.hasLevels) {
    throw new InvalidLeaderboardQueryError(`Game "${game.id}" has no levels`);
  }
  if (!Number.isInteger(level) || level < 1) {
    throw new InvalidLeaderboardQueryError(`Level must be an integer >= 1, got ${level}`);
  }
  return { kind: 'level', gameId: game.id, level };
}

function checkedLimit(limit: number): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LEADERBOARD_LIMIT) {
    throw new InvalidLeaderboardQueryError(
      `Limit must be an integer from 1 to ${MAX_LEADERBOARD_LIMIT}, got ${limit}`,
    );
  }
  return limit;
}

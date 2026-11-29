import { GameId, isGameId } from '../../domain/progress/game-id';
import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { IGameCatalog } from '../ports/out/game-catalog.port';

/**
 * Turns a requested game id into a GameId of a registered game. A malformed id cannot name a
 * registered game, so it is reported the same way as an unknown one.
 */
export async function registeredGame(catalog: IGameCatalog, requested: string): Promise<GameId> {
  if (!isGameId(requested) || !(await catalog.exists(requested))) {
    throw new GameNotFoundError(requested);
  }
  return requested;
}

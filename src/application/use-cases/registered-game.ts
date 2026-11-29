import { isGameId } from '../../domain/progress/game-id';
import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { IGameCatalog, RegisteredGame } from '../ports/out/game-catalog.port';

/**
 * Turns a requested game id into the registered game it names. A malformed id cannot name a
 * registered game, so it is reported the same way as an unknown one.
 */
export async function registeredGame(
  catalog: IGameCatalog,
  requested: string,
): Promise<RegisteredGame> {
  const game = isGameId(requested) ? await catalog.find(requested) : null;
  if (game === null) {
    throw new GameNotFoundError(requested);
  }
  return game;
}

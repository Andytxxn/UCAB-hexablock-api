import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { IGameCatalog, RegisteredGame } from '../ports/out/game-catalog.port';
import { registeredGame } from './registered-game';

/**
 * Turns a requested game id into a registered game that is played by levels. An endless game has no
 * level definitions, so for the level endpoints it does not exist, just like an unknown one.
 */
export async function levelBasedGame(
  catalog: IGameCatalog,
  requested: string,
): Promise<RegisteredGame> {
  const game = await registeredGame(catalog, requested);
  if (!game.hasLevels) {
    throw new GameNotFoundError(requested);
  }
  return game;
}

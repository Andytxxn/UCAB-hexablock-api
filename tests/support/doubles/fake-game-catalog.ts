import { IGameCatalog, RegisteredGame } from '../../../src/application/ports/out/game-catalog.port';
import { GameId } from '../../../src/domain/progress/game-id';

/** Level-based ids, as in the real configuration; any other registered id is endless. */
const LEVEL_BASED = new Set(['hexa-fit', 'hexa-sort']);

export class FakeGameCatalog implements IGameCatalog {
  constructor(private readonly ids: readonly string[] = ['hexa-lines', 'hexa-fit']) {}

  find(gameId: GameId): Promise<RegisteredGame | null> {
    const game = this.ids.includes(gameId)
      ? { id: gameId, hasLevels: LEVEL_BASED.has(gameId) }
      : null;
    return Promise.resolve(game);
  }
}

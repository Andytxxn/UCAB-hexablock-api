import { IGameCatalog } from '../../src/application/ports/out/game-catalog.port';
import { GameId } from '../../src/domain/progress/game-id';

export class FakeGameCatalog implements IGameCatalog {
  constructor(private readonly ids: readonly string[] = ['hexa-lines', 'hexa-fit']) {}

  exists(gameId: GameId): Promise<boolean> {
    return Promise.resolve(this.ids.includes(gameId));
  }
}

import { IGameCatalog } from '../../application/ports/out/game-catalog.port';
import { GameId, toGameId } from '../../domain/progress/game-id';

/** Adapter: the catalog is a fixed list given by the composition root. */
export class ConfiguredGameCatalog implements IGameCatalog {
  private readonly ids: ReadonlySet<GameId>;

  /** A malformed id is a configuration error, so it stops the API at start-up. */
  constructor(ids: readonly string[]) {
    this.ids = new Set(ids.map(toGameId));
  }

  exists(gameId: GameId): Promise<boolean> {
    return Promise.resolve(this.ids.has(gameId));
  }
}

import { IGameCatalog, RegisteredGame } from '../../application/ports/out/game-catalog.port';
import { GameId, toGameId } from '../../domain/progress/game-id';

/** How the composition root describes one game: plain values, checked when the catalog is built. */
export interface GameConfig {
  readonly id: string;
  readonly hasLevels: boolean;
}

/** Adapter: the catalog is a fixed list given by the composition root. */
export class ConfiguredGameCatalog implements IGameCatalog {
  private readonly games: ReadonlyMap<GameId, RegisteredGame>;

  /** A malformed id is a configuration error, so it stops the API at start-up. */
  constructor(games: readonly GameConfig[]) {
    this.games = new Map(
      games.map(({ id, hasLevels }) => {
        const gameId = toGameId(id);
        return [gameId, { id: gameId, hasLevels }];
      }),
    );
  }

  find(gameId: GameId): Promise<RegisteredGame | null> {
    return Promise.resolve(this.games.get(gameId) ?? null);
  }
}

import { GameId } from '../../../domain/progress/game-id';

/** A game variant the API serves, with what the use cases need to know about it. */
export interface RegisteredGame {
  readonly id: GameId;
  /** Played by levels (Hexa Fit, Hexa Sort) rather than endless (Hexa Lines, Hexa Merge). */
  readonly hasLevels: boolean;
}

/** Which game variants the API serves. Asynchronous so a database-backed catalog can replace it. */
export interface IGameCatalog {
  /** The registered game with that id, or null when there is none. */
  find(gameId: GameId): Promise<RegisteredGame | null>;
}

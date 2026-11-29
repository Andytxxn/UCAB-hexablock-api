import { GameId } from '../../../domain/progress/game-id';

/** Which game variants the API serves. Asynchronous so a database-backed catalog can replace it. */
export interface IGameCatalog {
  exists(gameId: GameId): Promise<boolean>;
}

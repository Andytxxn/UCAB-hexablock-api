import { Module } from '@nestjs/common';
import { ConfiguredGameCatalog } from '../infrastructure/games/configured-game-catalog';
import { REGISTERED_GAMES } from './games';
import { GAME_CATALOG } from './tokens';

/** The registered games, shared by every module whose use cases are parameterised by `gameId`. */
@Module({
  providers: [
    { provide: GAME_CATALOG, useFactory: () => new ConfiguredGameCatalog(REGISTERED_GAMES) },
  ],
  exports: [GAME_CATALOG],
})
export class GamesModule {}

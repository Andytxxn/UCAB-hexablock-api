import { Module } from '@nestjs/common';
import { AuthorizationDecorator } from '../application/aspects/authorization-decorator';
import { RequireRoleDecorator } from '../application/aspects/require-role-decorator';
import { IGameCatalog } from '../application/ports/out/game-catalog.port';
import { ILevelRepository } from '../application/ports/out/level-repository.port';
import { ITokenVerifier } from '../application/ports/out/token-verifier.port';
import { GetLevelUseCase } from '../application/use-cases/get-level.use-case';
import { GetLevelsUseCase } from '../application/use-cases/get-levels.use-case';
import { SaveLevelUseCase } from '../application/use-cases/save-level.use-case';
import { DatabaseConnection } from '../infrastructure/persistence/database';
import { DrizzleLevelRepository } from '../infrastructure/persistence/drizzle-level.repository';
import { LevelsController } from '../presentation/http/levels/levels.controller';
import { GET_LEVEL, GET_LEVELS, SAVE_LEVEL } from '../presentation/http/levels/levels.tokens';
import { AuthModule } from './auth.module';
import { GamesModule } from './games.module';
import { DATABASE_CONNECTION, GAME_CATALOG, LEVEL_REPOSITORY, TOKEN_VERIFIER } from './tokens';

/**
 * Composition root of the levels. Reading is public, so those use cases run unwrapped. Saving is
 * Authorization(RequireRole('admin', SaveLevel)): no token is a 401 and a player is a 403, both
 * before the use case runs.
 */
@Module({
  imports: [AuthModule, GamesModule],
  controllers: [LevelsController],
  providers: [
    {
      provide: LEVEL_REPOSITORY,
      useFactory: (connection: DatabaseConnection) => new DrizzleLevelRepository(connection.db),
      inject: [DATABASE_CONNECTION],
    },
    {
      provide: GET_LEVELS,
      useFactory: (games: IGameCatalog, levels: ILevelRepository) =>
        new GetLevelsUseCase(games, levels),
      inject: [GAME_CATALOG, LEVEL_REPOSITORY],
    },
    {
      provide: GET_LEVEL,
      useFactory: (games: IGameCatalog, levels: ILevelRepository) =>
        new GetLevelUseCase(games, levels),
      inject: [GAME_CATALOG, LEVEL_REPOSITORY],
    },
    {
      provide: SAVE_LEVEL,
      useFactory: (games: IGameCatalog, levels: ILevelRepository, tokens: ITokenVerifier) =>
        new AuthorizationDecorator(
          new RequireRoleDecorator(new SaveLevelUseCase(games, levels), 'admin'),
          tokens,
        ),
      inject: [GAME_CATALOG, LEVEL_REPOSITORY, TOKEN_VERIFIER],
    },
  ],
})
export class LevelsModule {}

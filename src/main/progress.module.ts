import { Module } from '@nestjs/common';
import { AuthorizationDecorator } from '../application/aspects/authorization-decorator';
import { IGameCatalog } from '../application/ports/out/game-catalog.port';
import { IProgressRepository } from '../application/ports/out/progress-repository.port';
import { ITokenVerifier } from '../application/ports/out/token-verifier.port';
import { GetProgressUseCase } from '../application/use-cases/get-progress.use-case';
import { SyncProgressUseCase } from '../application/use-cases/sync-progress.use-case';
import { ConfiguredGameCatalog } from '../infrastructure/games/configured-game-catalog';
import { DatabaseConnection } from '../infrastructure/persistence/database';
import { DrizzleProgressRepository } from '../infrastructure/persistence/drizzle-progress.repository';
import { ProgressController } from '../presentation/http/progress/progress.controller';
import { GET_PROGRESS, SYNC_PROGRESS } from '../presentation/http/progress/progress.tokens';
import { AuthModule } from './auth.module';
import { REGISTERED_GAMES } from './games';
import { DATABASE_CONNECTION, GAME_CATALOG, PROGRESS_REPOSITORY, TOKEN_VERIFIER } from './tokens';

/**
 * Composition root of progress: binds each port to its adapter and wraps each use case in the
 * authorization aspect, so neither use case can run without a verified caller.
 */
@Module({
  imports: [AuthModule],
  controllers: [ProgressController],
  providers: [
    { provide: GAME_CATALOG, useFactory: () => new ConfiguredGameCatalog(REGISTERED_GAMES) },
    {
      provide: PROGRESS_REPOSITORY,
      useFactory: (connection: DatabaseConnection) => new DrizzleProgressRepository(connection.db),
      inject: [DATABASE_CONNECTION],
    },
    {
      provide: GET_PROGRESS,
      useFactory: (games: IGameCatalog, progress: IProgressRepository, tokens: ITokenVerifier) =>
        new AuthorizationDecorator(new GetProgressUseCase(games, progress), tokens),
      inject: [GAME_CATALOG, PROGRESS_REPOSITORY, TOKEN_VERIFIER],
    },
    {
      provide: SYNC_PROGRESS,
      useFactory: (games: IGameCatalog, progress: IProgressRepository, tokens: ITokenVerifier) =>
        new AuthorizationDecorator(new SyncProgressUseCase(games, progress), tokens),
      inject: [GAME_CATALOG, PROGRESS_REPOSITORY, TOKEN_VERIFIER],
    },
  ],
})
export class ProgressModule {}

import { Module } from '@nestjs/common';
import { AuthorizationDecorator } from '../application/aspects/authorization-decorator';
import { CachingDecorator } from '../application/aspects/caching-decorator';
import { ActorRequest } from '../application/ports/in/actor';
import { GetLeaderboardInput } from '../application/ports/in/leaderboard.port';
import { IClock } from '../application/ports/out/clock.port';
import { IGameCatalog } from '../application/ports/out/game-catalog.port';
import { ILeaderboardQuery } from '../application/ports/out/leaderboard-query.port';
import { ITokenVerifier } from '../application/ports/out/token-verifier.port';
import { GetLeaderboardUseCase } from '../application/use-cases/get-leaderboard.use-case';
import { DatabaseConnection } from '../infrastructure/persistence/database';
import { DrizzleLeaderboardQuery } from '../infrastructure/persistence/drizzle-leaderboard.query';
import { LeaderboardController } from '../presentation/http/leaderboard/leaderboard.controller';
import { GET_LEADERBOARD } from '../presentation/http/leaderboard/leaderboard.tokens';
import { AuthModule } from './auth.module';
import { GamesModule } from './games.module';
import {
  CLOCK,
  DATABASE_CONNECTION,
  GAME_CATALOG,
  LEADERBOARD_QUERY,
  TOKEN_VERIFIER,
} from './tokens';

/** A leaderboard may be up to this old: a new score shows up at most 30 seconds after its sync. */
export const LEADERBOARD_CACHE_TTL_MS = 30_000;

/** Distinct (game, level, limit) requests kept at once; the oldest one goes first. */
export const LEADERBOARD_CACHE_MAX_ENTRIES = 1_000;

/** The leaderboard is the same for every caller, so the key leaves the actor out. */
const leaderboardKey = ({ input }: ActorRequest<GetLeaderboardInput>): string =>
  JSON.stringify([input.gameId, input.level ?? null, input.limit ?? null]);

/**
 * Composition root of the leaderboard: Authorization(Caching(GetLeaderboard)). Authorization is
 * outermost, so a caller without a valid token is refused before the cache is consulted.
 */
@Module({
  imports: [AuthModule, GamesModule],
  controllers: [LeaderboardController],
  providers: [
    {
      provide: LEADERBOARD_QUERY,
      useFactory: (connection: DatabaseConnection) => new DrizzleLeaderboardQuery(connection.db),
      inject: [DATABASE_CONNECTION],
    },
    {
      provide: GET_LEADERBOARD,
      useFactory: (
        games: IGameCatalog,
        leaderboard: ILeaderboardQuery,
        clock: IClock,
        tokens: ITokenVerifier,
      ) =>
        new AuthorizationDecorator(
          new CachingDecorator(new GetLeaderboardUseCase(games, leaderboard), clock, {
            keyOf: leaderboardKey,
            ttlMs: LEADERBOARD_CACHE_TTL_MS,
            maxEntries: LEADERBOARD_CACHE_MAX_ENTRIES,
          }),
          tokens,
        ),
      inject: [GAME_CATALOG, LEADERBOARD_QUERY, CLOCK, TOKEN_VERIFIER],
    },
  ],
})
export class LeaderboardModule {}

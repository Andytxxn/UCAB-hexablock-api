import { Controller, Get, Inject, Param, Query, ValidationPipe } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../application/ports/in/authenticated-request';
import type { GetLeaderboardInput } from '../../../application/ports/in/leaderboard.port';
import type { IUseCase } from '../../../application/ports/in/use-case';
import { LeaderboardEntry } from '../../../domain/leaderboard/ranking';
import { AccessToken } from '../auth/access-token.decorator';
import { LeaderboardEntryDto } from './dto/leaderboard-entry.dto';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto';
import { GET_LEADERBOARD } from './leaderboard.tokens';

type ProtectedGetLeaderboard = IUseCase<
  AuthenticatedRequest<GetLeaderboardInput>,
  readonly LeaderboardEntry[]
>;

// Query values arrive as strings: this pipe turns them into numbers before validating them. The
// global pipe does not transform, so the controller would otherwise receive the raw strings.
const QUERY_PIPE = new ValidationPipe({ whitelist: true, transform: true });

/** One controller for every variant: the game is the `gameId` path parameter. */
@Controller('games/:gameId/leaderboard')
export class LeaderboardController {
  constructor(@Inject(GET_LEADERBOARD) private readonly getLeaderboard: ProtectedGetLeaderboard) {}

  @Get()
  async get(
    @AccessToken() accessToken: string,
    @Param('gameId') gameId: string,
    @Query(QUERY_PIPE) query: LeaderboardQueryDto,
  ): Promise<LeaderboardEntryDto[]> {
    const entries = await this.getLeaderboard.execute({
      accessToken,
      input: { gameId, level: query.level, limit: query.limit },
    });
    return entries.map((entry) => LeaderboardEntryDto.from(entry));
  }
}

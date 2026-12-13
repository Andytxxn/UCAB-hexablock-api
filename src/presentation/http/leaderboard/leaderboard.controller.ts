import { Controller, Get, Inject, Param, Query, ValidationPipe } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthenticatedRequest } from '../../../application/ports/in/authenticated-request';
import type { GetLeaderboardInput } from '../../../application/ports/in/leaderboard.port';
import type { IUseCase } from '../../../application/ports/in/use-case';
import { LeaderboardEntry } from '../../../domain/leaderboard/ranking';
import { AccessToken } from '../auth/access-token.decorator';
import { BEARER_AUTH } from '../auth/bearer-auth';
import { ErrorResponseDto } from '../errors/error-response.dto';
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
@ApiTags('leaderboard')
@ApiBearerAuth(BEARER_AUTH)
@ApiParam({ name: 'gameId', example: 'hexa-fit', description: 'A registered game variant' })
@ApiUnauthorizedResponse({
  type: ErrorResponseDto,
  description: 'UNAUTHORIZED: the access token is missing, malformed, badly signed or expired',
})
@ApiNotFoundResponse({ type: ErrorResponseDto, description: 'GAME_NOT_FOUND: unknown gameId' })
@Controller('games/:gameId/leaderboard')
export class LeaderboardController {
  constructor(@Inject(GET_LEADERBOARD) private readonly getLeaderboard: ProtectedGetLeaderboard) {}

  @Get()
  @ApiOperation({
    summary: 'The best players of one game, or of one level of a level-based game',
    description:
      'Sorted by score, highest first. Endless games rank the high score; level-based games rank ' +
      'the best score of `level`, or without it the sum of the best scores of all levels. Players ' +
      'with a score of 0 or no progress in the game are left out. A level nobody has a score on ' +
      'gives an empty list. Results may be up to 30 seconds old.',
  })
  @ApiOkResponse({ type: [LeaderboardEntryDto] })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'VALIDATION_ERROR: level is given for an endless game or is below 1, or limit is outside 1-100',
  })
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

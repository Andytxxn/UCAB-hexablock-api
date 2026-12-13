import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Put } from '@nestjs/common';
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
import type {
  GetProgressInput,
  SyncProgressInput,
} from '../../../application/ports/in/progress.port';
import type { IUseCase } from '../../../application/ports/in/use-case';
import { PlayerProgress } from '../../../domain/progress/player-progress';
import { BEARER_AUTH } from '../auth/bearer-auth';
import { AccessToken } from '../auth/access-token.decorator';
import { ErrorResponseDto } from '../errors/error-response.dto';
import { ProgressDto } from './dto/progress.dto';
import { ProgressResponseDto } from './dto/progress-response.dto';
import { GET_PROGRESS, SYNC_PROGRESS } from './progress.tokens';

type Protected<TIn> = IUseCase<AuthenticatedRequest<TIn>, PlayerProgress>;

/**
 * One controller for every variant: the game is the `gameId` path parameter. The caller is always
 * the owner of the access token; no user id is read from the path or the body.
 */
@ApiTags('progress')
@ApiBearerAuth(BEARER_AUTH)
@ApiParam({ name: 'gameId', example: 'hexa-fit', description: 'A registered game variant' })
@ApiUnauthorizedResponse({
  type: ErrorResponseDto,
  description: 'UNAUTHORIZED: the access token is missing, malformed, badly signed or expired',
})
@ApiNotFoundResponse({ type: ErrorResponseDto, description: 'GAME_NOT_FOUND: unknown gameId' })
@Controller('games/:gameId/progress')
export class ProgressController {
  constructor(
    @Inject(GET_PROGRESS) private readonly getProgress: Protected<GetProgressInput>,
    @Inject(SYNC_PROGRESS) private readonly syncProgress: Protected<SyncProgressInput>,
  ) {}

  @Get()
  @ApiOperation({
    summary: "The caller's progress in one game",
    description: 'Empty (highScore 0, no records) when the caller has never synced this game.',
  })
  @ApiOkResponse({ type: ProgressResponseDto })
  async get(
    @AccessToken() accessToken: string,
    @Param('gameId') gameId: string,
  ): Promise<ProgressResponseDto> {
    const progress = await this.getProgress.execute({ accessToken, input: { gameId } });
    return ProgressResponseDto.from(progress);
  }

  @Put()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Merge the device's progress into the stored one",
    description:
      'Stores and returns the merge: the highest high score; per level the highest stars and best ' +
      'score, completed on either side; levels present on one side only are kept. Repeating a sync ' +
      'changes nothing, and concurrent syncs lose nothing.',
  })
  @ApiOkResponse({ type: ProgressResponseDto, description: 'The merged, stored progress' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description:
      'VALIDATION_ERROR: a field breaks its rules, a level is repeated, or gameId differs',
  })
  async sync(
    @AccessToken() accessToken: string,
    @Param('gameId') gameId: string,
    @Body() dto: ProgressDto,
  ): Promise<ProgressResponseDto> {
    const progress = await this.syncProgress.execute({
      accessToken,
      input: {
        gameId,
        progress: { gameId: dto.gameId, highScore: dto.highScore, records: dto.records },
      },
    });
    return ProgressResponseDto.from(progress);
  }
}

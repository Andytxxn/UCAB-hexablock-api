import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Put } from '@nestjs/common';
import { AuthenticatedRequest } from '../../../application/ports/in/authenticated-request';
import type {
  GetProgressInput,
  SyncProgressInput,
} from '../../../application/ports/in/progress.port';
import type { IUseCase } from '../../../application/ports/in/use-case';
import { PlayerProgress } from '../../../domain/progress/player-progress';
import { AccessToken } from '../auth/access-token.decorator';
import { ProgressDto } from './dto/progress.dto';
import { ProgressResponseDto } from './dto/progress-response.dto';
import { GET_PROGRESS, SYNC_PROGRESS } from './progress.tokens';

type Protected<TIn> = IUseCase<AuthenticatedRequest<TIn>, PlayerProgress>;

/**
 * One controller for every variant: the game is the `gameId` path parameter. The caller is always
 * the owner of the access token; no user id is read from the path or the body.
 */
@Controller('games/:gameId/progress')
export class ProgressController {
  constructor(
    @Inject(GET_PROGRESS) private readonly getProgress: Protected<GetProgressInput>,
    @Inject(SYNC_PROGRESS) private readonly syncProgress: Protected<SyncProgressInput>,
  ) {}

  @Get()
  async get(
    @AccessToken() accessToken: string,
    @Param('gameId') gameId: string,
  ): Promise<ProgressResponseDto> {
    const progress = await this.getProgress.execute({ accessToken, input: { gameId } });
    return ProgressResponseDto.from(progress);
  }

  @Put()
  @HttpCode(HttpStatus.OK)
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

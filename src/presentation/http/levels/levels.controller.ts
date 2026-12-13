import { Body, Controller, Get, HttpStatus, Inject, Param, Put, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthenticatedRequest } from '../../../application/ports/in/authenticated-request';
import type {
  IGetLevelsUseCase,
  IGetLevelUseCase,
  SaveLevelInput,
  SaveLevelResult,
} from '../../../application/ports/in/levels.port';
import type { IUseCase } from '../../../application/ports/in/use-case';
import { AccessToken } from '../auth/access-token.decorator';
import { BEARER_AUTH } from '../auth/bearer-auth';
import { ErrorResponseDto } from '../errors/error-response.dto';
import { MAX_STORED_INTEGER } from '../progress/dto/level-record.dto';
import { LevelDto } from './dto/level.dto';
import { PutLevelDto } from './dto/put-level.dto';
import { LevelNumberPipe } from './level-number.pipe';
import { GET_LEVEL, GET_LEVELS, SAVE_LEVEL } from './levels.tokens';

type ProtectedSaveLevel = IUseCase<AuthenticatedRequest<SaveLevelInput>, SaveLevelResult>;

const GAME_NOT_FOUND = 'GAME_NOT_FOUND: unknown gameId, or a game without levels';

const NumberParam = () =>
  ApiParam({
    name: 'number',
    schema: { type: 'integer', minimum: 1, maximum: MAX_STORED_INTEGER },
    example: 1,
    description: 'Position of the level in its game',
  });

/**
 * One controller for every level-based variant: the game is the `gameId` path parameter. Reading is
 * public; who may save is decided by the aspects around the save use case, not here.
 */
@ApiTags('levels')
@ApiParam({ name: 'gameId', example: 'hexa-fit', description: 'A registered level-based game' })
@ApiNotFoundResponse({ type: ErrorResponseDto, description: GAME_NOT_FOUND })
@Controller('games/:gameId/levels')
export class LevelsController {
  constructor(
    @Inject(GET_LEVELS) private readonly getLevels: IGetLevelsUseCase,
    @Inject(GET_LEVEL) private readonly getLevel: IGetLevelUseCase,
    @Inject(SAVE_LEVEL) private readonly saveLevel: ProtectedSaveLevel,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Every level of a level-based game',
    description: 'Public. Sorted by number; empty when the game has no levels yet.',
  })
  @ApiOkResponse({ type: [LevelDto] })
  async list(@Param('gameId') gameId: string): Promise<LevelDto[]> {
    const levels = await this.getLevels.execute({ gameId });
    return levels.map((level) => LevelDto.from(level));
  }

  @Get(':number')
  @NumberParam()
  @ApiOperation({ summary: 'One level of a level-based game', description: 'Public.' })
  @ApiOkResponse({ type: LevelDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR: number is not an integer from 1',
  })
  @ApiNotFoundResponse({
    type: ErrorResponseDto,
    description: `${GAME_NOT_FOUND}. LEVEL_NOT_FOUND: the game has no level with that number`,
  })
  async get(
    @Param('gameId') gameId: string,
    @Param('number', LevelNumberPipe) number: number,
  ): Promise<LevelDto> {
    return LevelDto.from(await this.getLevel.execute({ gameId, number }));
  }

  @Put(':number')
  @NumberParam()
  @ApiBearerAuth(BEARER_AUTH)
  @ApiOperation({
    summary: 'Create or replace a level (admins only)',
    description:
      'Creates the level with that number, or replaces it whole when it exists, so levels can be ' +
      'added without an app update. The id is derived from gameId and number; an id, gameId or ' +
      'number in the body is ignored.',
  })
  @ApiCreatedResponse({ type: LevelDto, description: 'The level was new' })
  @ApiOkResponse({ type: LevelDto, description: 'An existing level was replaced' })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR: unknown difficulty, data is not a JSON object, or bad number',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'UNAUTHORIZED: the access token is missing, malformed, badly signed or expired',
  })
  @ApiForbiddenResponse({
    type: ErrorResponseDto,
    description: 'FORBIDDEN: the caller is not an admin',
  })
  async save(
    @AccessToken() accessToken: string,
    @Param('gameId') gameId: string,
    @Param('number', LevelNumberPipe) number: number,
    @Body() dto: PutLevelDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LevelDto> {
    const { level, outcome } = await this.saveLevel.execute({
      accessToken,
      input: { gameId, number, difficulty: dto.difficulty, data: dto.data },
    });
    response.status(outcome === 'created' ? HttpStatus.CREATED : HttpStatus.OK);
    return LevelDto.from(level);
  }
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max } from 'class-validator';
import {
  DEFAULT_LEADERBOARD_LIMIT,
  MAX_LEADERBOARD_LIMIT,
} from '../../../../application/use-cases/get-leaderboard.use-case';
import { MAX_STORED_INTEGER } from '../../progress/dto/level-record.dto';

// Only the type and the storage limit are checked here. The leaderboard rules (limit 1 to 100,
// level >= 1, no level for an endless game) live in GetLeaderboardUseCase, so they hold whatever
// the entry point.
export class LeaderboardQueryDto {
  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: MAX_STORED_INTEGER,
    example: 3,
    description: 'Rank one level. Only for level-based games; omit it for the game-wide ranking',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Max(MAX_STORED_INTEGER)
  level?: number;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: MAX_LEADERBOARD_LIMIT,
    default: DEFAULT_LEADERBOARD_LIMIT,
    description: 'Maximum number of entries',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;
}

import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max } from 'class-validator';
import { MAX_STORED_INTEGER } from '../../progress/dto/level-record.dto';

// Only the type and the storage limit are checked here. The leaderboard rules (limit 1 to 100,
// level >= 1, no level for an endless game) live in GetLeaderboardUseCase, so they hold whatever
// the entry point.
export class LeaderboardQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Max(MAX_STORED_INTEGER)
  level?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;
}

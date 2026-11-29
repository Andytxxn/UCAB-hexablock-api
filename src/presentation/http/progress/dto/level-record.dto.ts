import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsInt, Max, Min } from 'class-validator';

/** Largest value of a PostgreSQL `integer` column: a bigger score is bad input, not a server error. */
export const MAX_STORED_INTEGER = 2_147_483_647;

// Only the shape and the storage limits are checked here; the progress rules (stars 0 to 3, no
// repeated level...) live in the domain, so they hold whatever the entry point.
export class LevelRecordDto {
  @ApiProperty({ example: 1, minimum: 1, maximum: MAX_STORED_INTEGER, description: 'Level number' })
  @IsInt()
  @Min(1)
  @Max(MAX_STORED_INTEGER)
  number: number;

  @ApiProperty({ example: 3, minimum: 0, maximum: 3, description: 'Best number of stars' })
  @IsInt()
  @Min(0)
  @Max(3)
  stars: number;

  @ApiProperty({ example: 1200, minimum: 0, maximum: MAX_STORED_INTEGER })
  @IsInt()
  @Min(0)
  @Max(MAX_STORED_INTEGER)
  bestScore: number;

  @ApiProperty({ example: true, description: 'Whether the level was ever completed' })
  @IsBoolean()
  completed: boolean;
}

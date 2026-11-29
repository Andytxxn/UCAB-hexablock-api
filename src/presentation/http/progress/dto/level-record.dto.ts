import { IsBoolean, IsInt, Max, Min } from 'class-validator';

/** Largest value of a PostgreSQL `integer` column: a bigger score is bad input, not a server error. */
export const MAX_STORED_INTEGER = 2_147_483_647;

// Only the shape and the storage limits are checked here; the progress rules (stars 0 to 3, no
// repeated level...) live in the domain, so they hold whatever the entry point.
export class LevelRecordDto {
  @IsInt()
  @Min(1)
  @Max(MAX_STORED_INTEGER)
  number: number;

  @IsInt()
  @Min(0)
  @Max(3)
  stars: number;

  @IsInt()
  @Min(0)
  @Max(MAX_STORED_INTEGER)
  bestScore: number;

  @IsBoolean()
  completed: boolean;
}

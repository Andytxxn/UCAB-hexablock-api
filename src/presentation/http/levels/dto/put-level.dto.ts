import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsObject } from 'class-validator';
import { DIFFICULTIES } from '../../../../domain/levels/difficulty';

/**
 * Body of PUT /games/{gameId}/levels/{number}. The id, the game and the number are not part of it:
 * the game and the number come from the path and the id is derived from them.
 */
export class PutLevelDto {
  @ApiProperty({ enum: DIFFICULTIES, example: 'medium' })
  @IsIn(DIFFICULTIES)
  difficulty: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: {
      figure: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
      ],
      pieces: [
        [
          { q: 0, r: 0 },
          { q: 1, r: 0 },
        ],
      ],
    },
    description:
      'The section specific to the gameId: any JSON object. Stored and returned as it is; the API ' +
      "never interprets it, the game's level Builder does.",
  })
  @IsObject()
  data: Record<string, unknown>;
}

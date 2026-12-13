import { ApiProperty } from '@nestjs/swagger';
import { DIFFICULTIES } from '../../../../domain/levels/difficulty';
import { LevelDefinition } from '../../../../domain/levels/level-definition';

/** One level definition: the common part of every variant plus its gameId-specific `data`. */
export class LevelDto {
  @ApiProperty({ example: 'hexa-fit-1', description: 'Derived from gameId and number' })
  id: string;

  @ApiProperty({ example: 'hexa-fit' })
  gameId: string;

  @ApiProperty({ example: 1, minimum: 1, description: 'Position of the level in its game' })
  number: number;

  @ApiProperty({ enum: DIFFICULTIES, example: 'easy' })
  difficulty: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    // Hexa Fit level 1 of levels/hexa-fit/01.json: cells are [q, r] axial coordinates.
    example: {
      figure: [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      pieces: [
        { id: 'a', cells: [[0, 0]] },
        {
          id: 'b',
          cells: [
            [0, 0],
            [-1, 1],
            [0, 1],
          ],
        },
      ],
      parMoves: 2,
      parSeconds: 30,
    },
    description: 'The section specific to the gameId, exactly as it was saved',
  })
  data: Record<string, unknown>;

  static from(level: LevelDefinition): LevelDto {
    return {
      id: level.id,
      gameId: level.gameId,
      number: level.number,
      difficulty: level.difficulty,
      data: { ...level.data },
    };
  }
}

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
    example: { figure: [{ q: 0, r: 0 }], pieces: [[{ q: 0, r: 0 }]] },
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

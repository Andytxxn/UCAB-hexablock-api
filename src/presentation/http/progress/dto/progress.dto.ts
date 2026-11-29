import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { LevelRecordDto, MAX_STORED_INTEGER } from './level-record.dto';

/** Far above the levels any variant ships; bounds the work a single request can cause. */
export const MAX_RECORDS = 1000;

/** Body of PUT /games/{gameId}/progress: the progress of one game as the device has it. */
export class ProgressDto {
  @ApiPropertyOptional({
    example: 'hexa-fit',
    description: 'Optional. When present it must equal the gameId of the path.',
  })
  @IsOptional()
  @IsString()
  gameId?: string;

  @ApiProperty({ example: 1500, minimum: 0, maximum: MAX_STORED_INTEGER })
  @IsInt()
  @Min(0)
  @Max(MAX_STORED_INTEGER)
  highScore: number;

  @ApiProperty({
    type: [LevelRecordDto],
    maxItems: MAX_RECORDS,
    description: 'At most one record per level. Endless variants send an empty list.',
  })
  @IsArray()
  @ArrayMaxSize(MAX_RECORDS)
  @ValidateNested({ each: true })
  @Type(() => LevelRecordDto)
  records: LevelRecordDto[];
}

import { ApiProperty } from '@nestjs/swagger';

/** Body of GET /health: the process is up and serving HTTP requests. */
export class HealthDto {
  @ApiProperty({ example: 'ok', enum: ['ok'] })
  status: 'ok';
}

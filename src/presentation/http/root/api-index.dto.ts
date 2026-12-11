import { ApiProperty } from '@nestjs/swagger';

/** Body of GET /: what the API is and where to go next. */
export class ApiIndexDto {
  @ApiProperty({ example: 'HexaBlock Suite API' })
  name: string;

  @ApiProperty({
    example: '/docs',
    description: 'Swagger UI; the OpenAPI document is at /docs-json',
  })
  docs: string;

  @ApiProperty({ example: '/health', description: 'Liveness check' })
  health: string;
}

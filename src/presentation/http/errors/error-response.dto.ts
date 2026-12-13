import { ApiProperty } from '@nestjs/swagger';
import { ErrorBody } from './error-response.filter';

class ErrorDetailDto {
  @ApiProperty({
    example: 'VALIDATION_ERROR',
    description:
      'Stable, machine-readable code: VALIDATION_ERROR, EMAIL_TAKEN, USERNAME_TAKEN, ' +
      'INVALID_CREDENTIALS, UNAUTHORIZED, FORBIDDEN, GAME_NOT_FOUND, LEVEL_NOT_FOUND, ' +
      'INTERNAL_ERROR, or the HTTP status name for other errors.',
  })
  code: string;

  @ApiProperty({ example: 'password must be 8 to 128 characters long' })
  message: string;
}

/** OpenAPI description of the single error body every endpoint returns. */
export class ErrorResponseDto implements ErrorBody {
  @ApiProperty({ type: ErrorDetailDto })
  error: ErrorDetailDto;
}

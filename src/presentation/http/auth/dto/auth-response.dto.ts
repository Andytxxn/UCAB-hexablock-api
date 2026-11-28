import { ApiProperty } from '@nestjs/swagger';
import { AuthResult } from '../../../../application/ports/in/auth-result';

/** OpenAPI description of AuthResult, the body the game's IAuthGateway reads. */
export class AuthResponseDto implements AuthResult {
  @ApiProperty({ format: 'uuid', example: '00da355f-cdf4-4e80-a3c9-d18bb1b8dbe5' })
  userId: string;

  @ApiProperty({ example: 'Hexa_Player' })
  username: string;

  @ApiProperty({
    description: 'JWT (HS256) valid for 7 days. Claims: userId, username, role.',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  token: string;
}

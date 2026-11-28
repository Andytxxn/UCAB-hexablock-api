import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../../../../domain/user/password';
import {
  USERNAME_ALLOWED_CHARACTERS,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from '../../../../domain/user/username';

// Only the shape is checked here; the username, email and password rules live in the domain value
// objects, so they are enforced the same way whatever the entry point. The limits shown in the
// OpenAPI document are read from those value objects, so the documentation cannot drift from them.
export class RegisterDto {
  @ApiProperty({
    example: 'Hexa_Player',
    minLength: USERNAME_MIN_LENGTH,
    maxLength: USERNAME_MAX_LENGTH,
    pattern: USERNAME_ALLOWED_CHARACTERS,
    description: 'Unique ignoring case. Leading and trailing spaces are removed.',
  })
  @IsString()
  username: string;

  @ApiProperty({
    example: 'player@example.com',
    format: 'email',
    maxLength: 254,
    description: 'Unique. Stored trimmed and in lowercase.',
  })
  @IsString()
  email: string;

  @ApiProperty({
    example: 'correct horse battery',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_LENGTH,
    format: 'password',
  })
  @IsString()
  password: string;
}

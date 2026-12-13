import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'player@example.com', format: 'email' })
  @IsString()
  email: string;

  @ApiProperty({ example: 'correct horse battery', format: 'password' })
  @IsString()
  password: string;
}

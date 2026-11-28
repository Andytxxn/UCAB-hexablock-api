import { IsString } from 'class-validator';

// Only the shape is checked here; the username, email and password rules live in the domain value
// objects, so they are enforced the same way whatever the entry point.
export class RegisterDto {
  @IsString()
  username: string;

  @IsString()
  email: string;

  @IsString()
  password: string;
}

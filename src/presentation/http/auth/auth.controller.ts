import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { AuthResult } from '../../../application/ports/in/auth-result';
import type { ILoginUseCase } from '../../../application/ports/in/login.port';
import type { IRegisterUserUseCase } from '../../../application/ports/in/register-user.port';
import { LOGIN, REGISTER_USER } from './auth.tokens';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(REGISTER_USER) private readonly registerUser: IRegisterUserUseCase,
    @Inject(LOGIN) private readonly login: ILoginUseCase,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterDto): Promise<AuthResult> {
    return this.registerUser.execute({
      username: dto.username,
      email: dto.email,
      password: dto.password,
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  logIn(@Body() dto: LoginDto): Promise<AuthResult> {
    return this.login.execute({ email: dto.email, password: dto.password });
  }
}

import { Body, Controller, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthResult } from '../../../application/ports/in/auth-result';
import type { ILoginUseCase } from '../../../application/ports/in/login.port';
import type { IRegisterUserUseCase } from '../../../application/ports/in/register-user.port';
import { ErrorResponseDto } from '../errors/error-response.dto';
import { LOGIN, REGISTER_USER } from './auth.tokens';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(REGISTER_USER) private readonly registerUser: IRegisterUserUseCase,
    @Inject(LOGIN) private readonly login: ILoginUseCase,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a player account and start a session' })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR: a field is missing or breaks its rules',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description: 'EMAIL_TAKEN or USERNAME_TAKEN',
  })
  register(@Body() dto: RegisterDto): Promise<AuthResult> {
    return this.registerUser.execute({
      username: dto.username,
      email: dto.email,
      password: dto.password,
    });
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start a session with email and password' })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiBadRequestResponse({
    type: ErrorResponseDto,
    description: 'VALIDATION_ERROR: a field is missing or the email is malformed',
  })
  @ApiUnauthorizedResponse({
    type: ErrorResponseDto,
    description: 'INVALID_CREDENTIALS: unknown email or wrong password (indistinguishable)',
  })
  logIn(@Body() dto: LoginDto): Promise<AuthResult> {
    return this.login.execute({ email: dto.email, password: dto.password });
  }
}

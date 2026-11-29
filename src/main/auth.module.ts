import { Module } from '@nestjs/common';
import { IClock } from '../application/ports/out/clock.port';
import { IIdGenerator } from '../application/ports/out/id-generator.port';
import { IPasswordHasher } from '../application/ports/out/password-hasher.port';
import { ITokenService } from '../application/ports/out/token-service.port';
import { IUserRepository } from '../application/ports/out/user-repository.port';
import { LoginUseCase } from '../application/use-cases/login.use-case';
import { RegisterUserUseCase } from '../application/use-cases/register-user.use-case';
import { DatabaseConnection } from '../infrastructure/persistence/database';
import { DrizzleUserRepository } from '../infrastructure/persistence/drizzle-user.repository';
import { Argon2PasswordHasher } from '../infrastructure/security/argon2-password-hasher';
import { JwtTokenService } from '../infrastructure/security/jwt-token-service';
import { SystemClock } from '../infrastructure/system/system-clock';
import { UuidIdGenerator } from '../infrastructure/system/uuid-id-generator';
import { AuthController } from '../presentation/http/auth/auth.controller';
import { LOGIN, REGISTER_USER } from '../presentation/http/auth/auth.tokens';
import { requireEnv } from './env';
import {
  CLOCK,
  DATABASE_CONNECTION,
  ID_GENERATOR,
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  TOKEN_VERIFIER,
  USER_REPOSITORY,
} from './tokens';

/**
 * Composition root of authentication: binds each port to its adapter and shares the verifier and
 * the clock with the other modules.
 */
@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: USER_REPOSITORY,
      useFactory: (connection: DatabaseConnection) => new DrizzleUserRepository(connection.db),
      inject: [DATABASE_CONNECTION],
    },
    { provide: PASSWORD_HASHER, useFactory: () => new Argon2PasswordHasher() },
    {
      provide: TOKEN_SERVICE,
      useFactory: () => new JwtTokenService(requireEnv(process.env, 'JWT_SECRET')),
    },
    // The same JwtTokenService instance verifies the tokens it issues.
    { provide: TOKEN_VERIFIER, useExisting: TOKEN_SERVICE },
    { provide: ID_GENERATOR, useFactory: () => new UuidIdGenerator() },
    { provide: CLOCK, useFactory: () => new SystemClock() },
    {
      provide: REGISTER_USER,
      useFactory: (
        users: IUserRepository,
        hasher: IPasswordHasher,
        tokens: ITokenService,
        ids: IIdGenerator,
        clock: IClock,
      ) => new RegisterUserUseCase(users, hasher, tokens, ids, clock),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, ID_GENERATOR, CLOCK],
    },
    {
      provide: LOGIN,
      useFactory: (users: IUserRepository, hasher: IPasswordHasher, tokens: ITokenService) =>
        new LoginUseCase(users, hasher, tokens),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE],
    },
  ],
  exports: [TOKEN_VERIFIER, CLOCK],
})
export class AuthModule {}

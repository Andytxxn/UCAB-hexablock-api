import { Email } from '../../domain/user/email';
import { InvalidCredentialsError } from '../../domain/user/errors';
import { AuthResult } from '../ports/in/auth-result';
import { ILoginUseCase, LoginCommand } from '../ports/in/login.port';
import { IPasswordHasher } from '../ports/out/password-hasher.port';
import { ITokenService } from '../ports/out/token-service.port';
import { IUserRepository } from '../ports/out/user-repository.port';

export class LoginUseCase implements ILoginUseCase {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
  ) {}

  async execute(command: LoginCommand): Promise<AuthResult> {
    const email = Email.create(command.email);

    // An unknown email and a wrong password fail the same way, so the response does not reveal
    // which emails are registered.
    const user = await this.users.findByEmail(email);
    if (!user || !(await this.hasher.verify(command.password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    const token = await this.tokens.issue({
      userId: user.id,
      username: user.username.value,
      role: user.role,
    });
    return { userId: user.id, username: user.username.value, token };
  }
}

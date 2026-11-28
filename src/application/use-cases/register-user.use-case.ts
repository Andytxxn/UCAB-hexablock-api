import { Email } from '../../domain/user/email';
import { EmailAlreadyTakenError, UsernameAlreadyTakenError } from '../../domain/user/errors';
import { Password } from '../../domain/user/password';
import { User } from '../../domain/user/user';
import { Username } from '../../domain/user/username';
import { AuthResult } from '../ports/in/auth-result';
import { IRegisterUserUseCase, RegisterUserCommand } from '../ports/in/register-user.port';
import { IClock } from '../ports/out/clock.port';
import { IIdGenerator } from '../ports/out/id-generator.port';
import { IPasswordHasher } from '../ports/out/password-hasher.port';
import { ITokenService } from '../ports/out/token-service.port';
import { IUserRepository } from '../ports/out/user-repository.port';

export class RegisterUserUseCase implements IRegisterUserUseCase {
  constructor(
    private readonly users: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly tokens: ITokenService,
    private readonly ids: IIdGenerator,
    private readonly clock: IClock,
  ) {}

  async execute(command: RegisterUserCommand): Promise<AuthResult> {
    const username = Username.create(command.username);
    const email = Email.create(command.email);
    const password = Password.create(command.password);

    if (await this.users.findByEmail(email)) throw new EmailAlreadyTakenError();
    if (await this.users.findByUsername(username)) throw new UsernameAlreadyTakenError();

    const user = User.register({
      id: this.ids.next(),
      username,
      email,
      passwordHash: await this.hasher.hash(password.value),
      createdAt: this.clock.now(),
    });
    await this.users.save(user);

    const token = await this.tokens.issue({
      userId: user.id,
      username: user.username.value,
      role: user.role,
    });
    return { userId: user.id, username: user.username.value, token };
  }
}

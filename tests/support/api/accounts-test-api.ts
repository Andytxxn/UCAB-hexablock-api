import { AuthResult } from '../../../src/application/ports/in/auth-result';
import { ChangeUserRoleUseCase } from '../../../src/application/use-cases/change-user-role.use-case';
import { LoginUseCase } from '../../../src/application/use-cases/login.use-case';
import { RegisterUserUseCase } from '../../../src/application/use-cases/register-user.use-case';
import { Email } from '../../../src/domain/user/email';
import {
  EmailAlreadyTakenError,
  InvalidCredentialsError,
  InvalidUserDataError,
  UserNotFoundError,
  UsernameAlreadyTakenError,
} from '../../../src/domain/user/errors';
import { Role, User } from '../../../src/domain/user/user';
import { FakePasswordHasher } from '../doubles/fake-password-hasher';
import { FakeTokenService } from '../doubles/fake-token-service';
import { FixedClock } from '../doubles/fixed-clock';
import { InMemoryUserRepository } from '../doubles/in-memory-user.repository';
import { SequentialIdGenerator } from '../doubles/sequential-id-generator';
import { UserMother } from '../mothers/user-mother';

/** An account as its owner types it. */
export interface Account {
  readonly username: string;
  readonly email: string;
  readonly password: string;
}

const REFUSALS = {
  'the email is taken': EmailAlreadyTakenError,
  'the username is taken': UsernameAlreadyTakenError,
  'the credentials are wrong': InvalidCredentialsError,
  'no user has that email': UserNotFoundError,
} as const;

/**
 * Testing API of the accounts (API-01): registering, logging in and changing a role, over an in-memory
 * user repository. The password hasher, the token service, the id generator and the clock are fakes: a
 * new account gets the id `user-1`, and a token can be read back to see what it carries.
 */
export class AccountsTestAPI {
  private readonly accounts: User[] = [];
  private readonly users = new InMemoryUserRepository();
  private readonly hasher = new FakePasswordHasher();
  private readonly tokens = new FakeTokenService();
  private signedIn?: AuthResult;
  private stored: User | null = null;
  private countBefore = 0;
  private error?: unknown;

  givenARegisteredPlayer({ username, email, password }: Account): this {
    this.accounts.push(
      UserMother.registered({
        id: `id-of-${username}`,
        username,
        email,
        passwordHash: `hashed:${password}`,
      }),
    );
    return this;
  }

  givenARegisteredAdmin({ username, email, password }: Account): this {
    this.accounts.push(
      UserMother.admin({
        id: `id-of-${username}`,
        username,
        email,
        passwordHash: `hashed:${password}`,
      }),
    );
    return this;
  }

  async whenSomeoneRegisters(account: Account): Promise<this> {
    return this.attempt(account.email, async () => {
      this.signedIn = await new RegisterUserUseCase(
        this.users,
        this.hasher,
        this.tokens,
        new SequentialIdGenerator(),
        new FixedClock(),
      ).execute(account);
    });
  }

  async whenSomeoneLogsIn(email: string, password: string): Promise<this> {
    return this.attempt(email, async () => {
      this.signedIn = await new LoginUseCase(this.users, this.hasher, this.tokens).execute({
        email,
        password,
      });
    });
  }

  /** What `npm run user:set-role` does. Afterwards `then…` reads the account with that email. */
  async whenAnOperatorSetsTheRoleOf(email: string, role: string): Promise<this> {
    return this.attempt(email, async () => {
      await new ChangeUserRoleUseCase(this.users).execute({ email, role });
    });
  }

  /** The id and the username the caller gets back. */
  thenTheySignInAs(userId: string, username: string): this {
    expect(this.error).toBeUndefined();
    expect([this.signedIn?.userId, this.signedIn?.username]).toEqual([userId, username]);
    return this;
  }

  thenTheirTokenSaysTheyAre(username: string, role: Role): this {
    const claims = this.signedIn && this.tokens.decode(this.signedIn.token);
    expect([claims?.userId, claims?.username, claims?.role]).toEqual([
      this.signedIn?.userId,
      username,
      role,
    ]);
    return this;
  }

  /** The account stored under the email the action used. */
  thenTheStoredAccountIs(account: { username: string; email: string; role: Role }): this {
    expect({
      username: this.stored?.username.value,
      email: this.stored?.email.value,
      role: this.stored?.role,
    }).toEqual(account);
    return this;
  }

  /** What is stored is what the password hasher gives for that password, never the password. */
  thenThePasswordIsStoredHashed(password: string): this {
    expect(this.stored?.passwordHash).toBe(`hashed:${password}`);
    return this;
  }

  thenItIsRefusedBecause(reason: keyof typeof REFUSALS): this {
    expect(this.error).toBeInstanceOf(REFUSALS[reason]);
    return this;
  }

  /** Refused as invalid data, naming the field that breaks its rules. */
  thenItIsRefusedForIts(field: 'username' | 'email' | 'password' | 'role'): this {
    expect(this.error).toBeInstanceOf(InvalidUserDataError);
    expect((this.error as InvalidUserDataError).field).toBe(field);
    return this;
  }

  thenNoAccountIsCreated(): this {
    expect(this.users.count()).toBe(this.countBefore);
    return this;
  }

  /** Stores the given accounts, runs the action, keeps its error and reads the account of `email`. */
  private async attempt(email: string, action: () => Promise<void>): Promise<this> {
    for (const account of this.accounts) await this.users.save(account);
    this.countBefore = this.users.count();
    try {
      await action();
    } catch (error) {
      this.error = error;
    }
    try {
      this.stored = await this.users.findByEmail(Email.create(email));
    } catch {
      this.stored = null;
    }
    return this;
  }
}

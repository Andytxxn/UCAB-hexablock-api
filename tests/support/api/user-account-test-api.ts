import { Email } from '../../../src/domain/user/email';
import { InvalidUserDataError } from '../../../src/domain/user/errors';
import { Password } from '../../../src/domain/user/password';
import { Role, User } from '../../../src/domain/user/user';
import { Username } from '../../../src/domain/user/username';
import { UserMother } from '../mothers/user-mother';

/** What someone types to register. Whatever a test leaves out is valid. */
export interface Registration {
  readonly username?: string;
  readonly email?: string;
  readonly password?: string;
}

/**
 * Testing API of the user account: who a user is once registered, and the rules of a username, an email
 * and a password. It registers through the value objects and `User.register`, as the register use case does.
 */
export class UserAccountTestAPI {
  private user?: User;
  private before?: User;
  private password?: Password;
  private error?: unknown;

  givenARegisteredPlayer(): this {
    this.user = UserMother.registered();
    return this;
  }

  whenSomeoneRegistersWith(registration: Registration): this {
    try {
      this.password = Password.create(registration.password ?? 'a valid password');
      this.user = User.register({
        id: 'user-1',
        username: Username.create(registration.username ?? 'hexa_player'),
        email: Email.create(registration.email ?? 'player@example.com'),
        passwordHash: 'hash of the password',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  whenSomeoneRegistersWithAUsernameOf(characters: number): this {
    return this.whenSomeoneRegistersWith({ username: 'u'.repeat(characters) });
  }

  whenSomeoneRegistersWithAnEmailOf(characters: number): this {
    const domain = '@example.com';
    return this.whenSomeoneRegistersWith({
      email: 'e'.repeat(characters - domain.length) + domain,
    });
  }

  whenSomeoneRegistersWithAPasswordOf(characters: number): this {
    return this.whenSomeoneRegistersWith({ password: 'p'.repeat(characters) });
  }

  /** A user as a repository loads it, with the role it had. */
  whenAStoredUserIsLoadedWithTheRole(role: Role): this {
    const stored = UserMother.registered();
    this.user = User.restore({
      id: stored.id,
      username: stored.username,
      email: stored.email,
      passwordHash: stored.passwordHash,
      createdAt: stored.createdAt,
      role,
    });
    return this;
  }

  whenTheRoleChangesTo(role: Role): this {
    this.before = this.user;
    this.user = this.user?.withRole(role);
    return this;
  }

  thenTheAccountIsAccepted(): this {
    expect(this.error).toBeUndefined();
    return this;
  }

  thenTheRoleIs(role: Role): this {
    expect(this.user?.role).toBe(role);
    return this;
  }

  thenTheUsernameIs(username: string): this {
    expect(this.user?.username.value).toBe(username);
    return this;
  }

  thenTheEmailIs(email: string): this {
    expect(this.user?.email.value).toBe(email);
    return this;
  }

  thenThePasswordIs(password: string): this {
    expect(this.password?.value).toBe(password);
    return this;
  }

  /** Refused as invalid data, naming the field that breaks its rules. */
  thenItIsRefusedForIts(field: 'username' | 'email' | 'password'): this {
    expect(this.error).toBeInstanceOf(InvalidUserDataError);
    expect((this.error as InvalidUserDataError).field).toBe(field);
    return this;
  }

  /** It is the same user: same id, username and email as before the change. */
  thenItIsStillTheSameUser(): this {
    expect([this.user?.id, this.user?.username, this.user?.email]).toEqual([
      this.before?.id,
      this.before?.username,
      this.before?.email,
    ]);
    return this;
  }

  /** A user is immutable: the one from before the change keeps its role. */
  thenTheUserFromBeforeTheChangeIsStillA(role: Role): this {
    expect(this.before?.role).toBe(role);
    return this;
  }
}

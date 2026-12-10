import { Email } from '../../../src/domain/user/email';
import { User } from '../../../src/domain/user/user';
import { Username } from '../../../src/domain/user/username';

interface UserOverrides {
  id?: string;
  username?: string;
  email?: string;
  /** What `FakePasswordHasher` gives for a password is `hashed:<password>`. */
  passwordHash?: string;
}

/** Object Mother: registered users, built with the real value objects so their rules hold. */
export class UserMother {
  /** A player registered on 2026-01-01: `existing`, existing@example.com, password `existing-pass`. */
  static registered(overrides: UserOverrides = {}): User {
    return User.register({
      id: overrides.id ?? 'existing-user',
      username: Username.create(overrides.username ?? 'existing'),
      email: Email.create(overrides.email ?? 'existing@example.com'),
      passwordHash: overrides.passwordHash ?? 'hashed:existing-pass',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
  }

  /** The same user, promoted to admin. */
  static admin(overrides: UserOverrides = {}): User {
    return UserMother.registered(overrides).withRole('admin');
  }
}

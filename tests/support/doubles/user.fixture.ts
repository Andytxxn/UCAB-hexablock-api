import { Email } from '../../../src/domain/user/email';
import { User } from '../../../src/domain/user/user';
import { Username } from '../../../src/domain/user/username';

interface UserFixture {
  id?: string;
  username?: string;
  email?: string;
  passwordHash?: string;
}

export function buildUser(overrides: UserFixture = {}): User {
  return User.register({
    id: overrides.id ?? 'existing-user',
    username: Username.create(overrides.username ?? 'existing'),
    email: Email.create(overrides.email ?? 'existing@example.com'),
    passwordHash: overrides.passwordHash ?? 'hashed:existing-pass',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  });
}

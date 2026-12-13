import { IUserRepository } from '../../../src/application/ports/out/user-repository.port';
import { Email } from '../../../src/domain/user/email';
import { EmailAlreadyTakenError, UsernameAlreadyTakenError } from '../../../src/domain/user/errors';
import { User } from '../../../src/domain/user/user';
import { Username } from '../../../src/domain/user/username';

export class InMemoryUserRepository implements IUserRepository {
  private readonly users: User[] = [];

  findByEmail(email: Email): Promise<User | null> {
    return Promise.resolve(this.users.find((u) => u.email.value === email.value) ?? null);
  }

  findByUsername(username: Username): Promise<User | null> {
    const wanted = username.value.toLowerCase();
    return Promise.resolve(
      this.users.find((u) => u.username.value.toLowerCase() === wanted) ?? null,
    );
  }

  async save(user: User): Promise<void> {
    if (await this.findByEmail(user.email)) throw new EmailAlreadyTakenError();
    if (await this.findByUsername(user.username)) throw new UsernameAlreadyTakenError();
    this.users.push(user);
  }

  updateRole(user: User): Promise<void> {
    const index = this.users.findIndex((u) => u.id === user.id);
    if (index >= 0) this.users[index] = user;
    return Promise.resolve();
  }

  count(): number {
    return this.users.length;
  }
}

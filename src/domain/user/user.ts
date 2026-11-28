import { Email } from './email';
import { Username } from './username';

export type Role = 'player' | 'admin';

export interface NewUserData {
  id: string;
  username: Username;
  email: Email;
  passwordHash: string;
  createdAt: Date;
}

export interface StoredUserData extends NewUserData {
  role: Role;
}

export class User {
  private constructor(
    readonly id: string,
    readonly username: Username,
    readonly email: Email,
    readonly passwordHash: string,
    readonly role: Role,
    readonly createdAt: Date,
  ) {}

  /** Self-registration always creates a player; admins are granted by other means. */
  static register(data: NewUserData): User {
    return new User(
      data.id,
      data.username,
      data.email,
      data.passwordHash,
      'player',
      data.createdAt,
    );
  }

  /** Rebuilds a user that already exists, e.g. when a repository loads it. */
  static restore(data: StoredUserData): User {
    return new User(
      data.id,
      data.username,
      data.email,
      data.passwordHash,
      data.role,
      data.createdAt,
    );
  }
}

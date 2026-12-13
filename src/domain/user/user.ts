import { Email } from './email';
import { Username } from './username';

export const ROLES = ['player', 'admin'] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return ROLES.includes(value as Role);
}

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

  /** The same user with another role. Immutable: this user is left unchanged. */
  withRole(role: Role): User {
    return new User(this.id, this.username, this.email, this.passwordHash, role, this.createdAt);
  }
}

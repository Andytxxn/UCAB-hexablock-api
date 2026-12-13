import { Email } from '../../../domain/user/email';
import { User } from '../../../domain/user/user';
import { Username } from '../../../domain/user/username';

export interface IUserRepository {
  findByEmail(email: Email): Promise<User | null>;

  /** Usernames are unique ignoring case: "Hexa" and "hexa" are the same username. */
  findByUsername(username: Username): Promise<User | null>;

  /**
   * Persists a new user.
   * @throws EmailAlreadyTakenError or UsernameAlreadyTakenError when another user already holds it,
   * which can happen even after a successful lookup if two registrations race.
   */
  save(user: User): Promise<void>;

  /** Stores the role of an existing user; nothing else of the user changes. */
  updateRole(user: User): Promise<void>;
}

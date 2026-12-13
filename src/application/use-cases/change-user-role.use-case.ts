import { Email } from '../../domain/user/email';
import { InvalidUserDataError, UserNotFoundError } from '../../domain/user/errors';
import { isRole, ROLES, User } from '../../domain/user/user';
import { IUseCase } from '../ports/in/use-case';
import { IUserRepository } from '../ports/out/user-repository.port';

export interface ChangeUserRoleInput {
  readonly email: string;
  readonly role: string;
}

/**
 * Promotes a user to admin or demotes it to player. Not exposed over HTTP: only an operator with
 * access to the database runs it (`npm run user:set-role`). The new role reaches the API in the next
 * token the user gets, so the user must log in again.
 */
export class ChangeUserRoleUseCase implements IUseCase<ChangeUserRoleInput, User> {
  constructor(private readonly users: IUserRepository) {}

  async execute(input: ChangeUserRoleInput): Promise<User> {
    const email = Email.create(input.email);
    if (!isRole(input.role)) {
      throw new InvalidUserDataError('role', `must be one of ${ROLES.join(', ')}`);
    }
    const user = await this.users.findByEmail(email);
    if (user === null) {
      throw new UserNotFoundError(email.value);
    }
    const changed = user.withRole(input.role);
    await this.users.updateRole(changed);
    return changed;
  }
}

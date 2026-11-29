import { DomainError } from '../shared/domain-error';

export class InvalidUserDataError extends DomainError {
  constructor(
    readonly field: 'username' | 'email' | 'password' | 'role',
    reason: string,
  ) {
    super(`${field} ${reason}`);
  }
}

export class EmailAlreadyTakenError extends DomainError {
  constructor() {
    super('email is already registered');
  }
}

export class UsernameAlreadyTakenError extends DomainError {
  constructor() {
    super('username is already taken');
  }
}

export class UserNotFoundError extends DomainError {
  constructor(email: string) {
    super(`no user is registered with email ${email}`);
  }
}

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('email or password is incorrect');
  }
}

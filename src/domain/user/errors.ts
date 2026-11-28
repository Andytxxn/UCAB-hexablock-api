export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class InvalidUserDataError extends DomainError {
  constructor(
    readonly field: 'username' | 'email' | 'password',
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

export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('email or password is incorrect');
  }
}

import { InvalidUserDataError } from './errors';

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

export class Username {
  private constructor(readonly value: string) {}

  static create(raw: string): Username {
    const value = raw.trim();
    if (!USERNAME_PATTERN.test(value)) {
      throw new InvalidUserDataError(
        'username',
        'must be 3 to 20 characters long and contain only letters, digits or underscores',
      );
    }
    return new Username(value);
  }
}

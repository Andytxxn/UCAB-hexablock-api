import { InvalidUserDataError } from './errors';

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const USERNAME_ALLOWED_CHARACTERS = '^[A-Za-z0-9_]+$';

const ALLOWED = new RegExp(USERNAME_ALLOWED_CHARACTERS);

export class Username {
  private constructor(readonly value: string) {}

  static create(raw: string): Username {
    const value = raw.trim();
    const validLength = value.length >= USERNAME_MIN_LENGTH && value.length <= USERNAME_MAX_LENGTH;
    if (!validLength || !ALLOWED.test(value)) {
      throw new InvalidUserDataError(
        'username',
        `must be ${USERNAME_MIN_LENGTH} to ${USERNAME_MAX_LENGTH} characters long and contain only letters, digits or underscores`,
      );
    }
    return new Username(value);
  }
}

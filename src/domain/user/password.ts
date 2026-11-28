import { InvalidUserDataError } from './errors';

const MIN_LENGTH = 8;
const MAX_LENGTH = 128;

/** A plain-text password that satisfies the password rules. Never persisted: only its hash is. */
export class Password {
  private constructor(readonly value: string) {}

  static create(raw: string): Password {
    if (raw.length < MIN_LENGTH || raw.length > MAX_LENGTH) {
      throw new InvalidUserDataError(
        'password',
        `must be ${MIN_LENGTH} to ${MAX_LENGTH} characters long`,
      );
    }
    return new Password(raw);
  }
}

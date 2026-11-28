import { InvalidUserDataError } from './errors';

// Deliberately permissive: one "@", no spaces, a dot in the domain. Full RFC 5322 validation rejects
// little in practice; the only real proof that an address works is delivering to it.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// RFC 5321 limits a forward path to 256 octets, i.e. 254 characters for the address itself.
const MAX_LENGTH = 254;

export class Email {
  private constructor(readonly value: string) {}

  static create(raw: string): Email {
    const value = raw.trim().toLowerCase();
    if (value.length > MAX_LENGTH) {
      throw new InvalidUserDataError('email', `must be at most ${MAX_LENGTH} characters`);
    }
    if (!EMAIL_PATTERN.test(value)) {
      throw new InvalidUserDataError('email', 'must be a valid email address');
    }
    return new Email(value);
  }
}

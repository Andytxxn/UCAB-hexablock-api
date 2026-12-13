import * as argon2 from 'argon2';
import { IPasswordHasher } from '../../application/ports/out/password-hasher.port';

/** Adapter: exposes the argon2 library through the IPasswordHasher port. */
export class Argon2PasswordHasher implements IPasswordHasher {
  hash(plain: string): Promise<string> {
    // argon2id with the library defaults (64 MiB, t=3, p=4), above the OWASP minimums.
    return argon2.hash(plain, { type: argon2.argon2id });
  }

  async verify(plain: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plain);
    } catch {
      // argon2 throws when the stored value is not a valid hash; that never authenticates anyone.
      return false;
    }
  }
}

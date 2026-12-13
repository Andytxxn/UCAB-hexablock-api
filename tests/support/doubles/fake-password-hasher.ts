import { IPasswordHasher } from '../../../src/application/ports/out/password-hasher.port';

/** Reversible on purpose: fast and predictable. Never use outside tests. */
export class FakePasswordHasher implements IPasswordHasher {
  hash(plain: string): Promise<string> {
    return Promise.resolve(`hashed:${plain}`);
  }

  verify(plain: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hashed:${plain}`);
  }
}

import { TokenClaims } from '../../../src/application/ports/out/token-service.port';
import { ITokenVerifier } from '../../../src/application/ports/out/token-verifier.port';

/** Accepts only the tokens it was told about. */
export class FakeTokenVerifier implements ITokenVerifier {
  private readonly valid = new Map<string, TokenClaims>();

  accept(token: string, claims: TokenClaims): this {
    this.valid.set(token, claims);
    return this;
  }

  verify(token: string): Promise<TokenClaims | null> {
    return Promise.resolve(this.valid.get(token) ?? null);
  }
}

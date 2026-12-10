import { ITokenService, TokenClaims } from '../../../src/application/ports/out/token-service.port';

/** Encodes the claims as readable JSON so tests can check what a token carries. */
export class FakeTokenService implements ITokenService {
  issue(claims: TokenClaims): Promise<string> {
    return Promise.resolve(`token:${JSON.stringify(claims)}`);
  }

  decode(token: string): TokenClaims {
    return JSON.parse(token.slice('token:'.length)) as TokenClaims;
  }
}

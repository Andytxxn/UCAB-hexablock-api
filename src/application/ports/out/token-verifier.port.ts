import { TokenClaims } from './token-service.port';

/**
 * Checks an access token. Separate from ITokenService (ISP): the use cases that issue tokens never
 * verify them, and the authorization aspect never issues them.
 */
export interface ITokenVerifier {
  /** The claims of a valid token; null when it is malformed, badly signed or expired. */
  verify(token: string): Promise<TokenClaims | null>;
}

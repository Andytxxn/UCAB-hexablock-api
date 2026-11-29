import { JwtService } from '@nestjs/jwt';
import { ITokenService, TokenClaims } from '../../application/ports/out/token-service.port';
import { ITokenVerifier } from '../../application/ports/out/token-verifier.port';
import { Role } from '../../domain/user/user';

const TOKEN_LIFETIME = '7d';
const ROLES: readonly Role[] = ['player', 'admin'];

/** Adapter: exposes @nestjs/jwt (HS256) through the ITokenService and ITokenVerifier ports. */
export class JwtTokenService implements ITokenService, ITokenVerifier {
  private readonly jwt: JwtService;

  constructor(secret: string) {
    if (!secret) throw new Error('JWT secret must not be empty');
    this.jwt = new JwtService({ secret, signOptions: { expiresIn: TOKEN_LIFETIME } });
  }

  issue(claims: TokenClaims): Promise<string> {
    return this.jwt.signAsync({
      userId: claims.userId,
      username: claims.username,
      role: claims.role,
    });
  }

  async verify(token: string): Promise<TokenClaims | null> {
    let payload: Record<string, unknown>;
    try {
      // Checks the signature and the expiry; throws on any failure.
      payload = await this.jwt.verifyAsync<Record<string, unknown>>(token);
    } catch {
      return null;
    }
    return toClaims(payload);
  }
}

/** A correctly signed token may still carry an unexpected payload; only well-formed claims pass. */
function toClaims(payload: Record<string, unknown>): TokenClaims | null {
  const { userId, username, role } = payload;
  if (typeof userId !== 'string' || userId === '') return null;
  if (typeof username !== 'string') return null;
  if (!ROLES.includes(role as Role)) return null;
  return { userId, username, role: role as Role };
}

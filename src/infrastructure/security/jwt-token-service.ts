import { JwtService } from '@nestjs/jwt';
import { ITokenService, TokenClaims } from '../../application/ports/out/token-service.port';

const TOKEN_LIFETIME = '7d';

/** Adapter: exposes @nestjs/jwt (HS256) through the ITokenService port. */
export class JwtTokenService implements ITokenService {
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
}

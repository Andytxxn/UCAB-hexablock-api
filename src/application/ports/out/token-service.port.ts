import { Role } from '../../../domain/user/user';

export interface TokenClaims {
  userId: string;
  username: string;
  role: Role;
}

export interface ITokenService {
  issue(claims: TokenClaims): Promise<string>;
}

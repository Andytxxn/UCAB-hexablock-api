/** What a successful registration or login returns; the game client's IAuthGateway expects it. */
export interface AuthResult {
  userId: string;
  username: string;
  token: string;
}

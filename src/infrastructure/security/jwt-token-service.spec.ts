import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from './jwt-token-service';

describe('JwtTokenService', () => {
  const secret = 'test-secret-that-is-long-enough-for-hs256';
  const claims = { userId: 'user-1', username: 'hexa', role: 'player' as const };
  const verifier = new JwtService({ secret });

  it('should_issue_token_carrying_user_claims_when_claims_are_given', async () => {
    // Arrange
    const tokens = new JwtTokenService(secret);

    // Act
    const token = await tokens.issue(claims);

    // Assert
    const payload = await verifier.verifyAsync<Record<string, unknown>>(token);
    expect(payload).toMatchObject(claims);
  });

  it('should_expire_token_seven_days_after_issue_when_token_is_issued', async () => {
    // Arrange
    const tokens = new JwtTokenService(secret);

    // Act
    const token = await tokens.issue(claims);

    // Assert
    const payload = await verifier.verifyAsync<{ iat: number; exp: number }>(token);
    expect(payload.exp - payload.iat).toBe(7 * 24 * 60 * 60);
  });

  it('should_issue_token_that_fails_verification_when_another_secret_is_used', async () => {
    // Arrange
    const tokens = new JwtTokenService(secret);
    const otherVerifier = new JwtService({ secret: 'another-secret-that-is-also-long-enough' });

    // Act
    const token = await tokens.issue(claims);

    // Assert
    await expect(otherVerifier.verifyAsync(token)).rejects.toThrow();
  });

  it('should_refuse_to_start_when_secret_is_empty', () => {
    // Arrange
    const create = () => new JwtTokenService('');

    // Act & Assert
    expect(create).toThrow();
  });
});

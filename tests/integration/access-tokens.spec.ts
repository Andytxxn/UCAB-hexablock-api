import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from '../../src/infrastructure/security/jwt-token-service';

describe('Access tokens: issued and verified as JWT', () => {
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

  describe('verify', () => {
    it('should_return_claims_when_token_was_issued_with_the_same_secret', async () => {
      // Arrange
      const tokens = new JwtTokenService(secret);
      const token = await tokens.issue(claims);

      // Act
      const verified = await tokens.verify(token);

      // Assert
      expect(verified).toEqual(claims);
    });

    it('should_return_null_when_token_is_signed_with_another_secret', async () => {
      // Arrange
      const token = await new JwtTokenService('another-secret-that-is-also-long-enough').issue(
        claims,
      );

      // Act
      const verified = await new JwtTokenService(secret).verify(token);

      // Assert
      expect(verified).toBeNull();
    });

    it('should_return_null_when_token_has_expired', async () => {
      // Arrange
      const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
      const token = await verifier.signAsync({ ...claims, exp: oneMinuteAgo });

      // Act
      const verified = await new JwtTokenService(secret).verify(token);

      // Assert
      expect(verified).toBeNull();
    });

    it.each([
      ['token is empty', ''],
      ['token is not a jwt', 'not-a-jwt'],
    ])('should_return_null_when_%s', async (_condition, token) => {
      // Arrange
      const tokens = new JwtTokenService(secret);

      // Act
      const verified = await tokens.verify(token);

      // Assert
      expect(verified).toBeNull();
    });

    it.each([
      ['user id is missing', { username: 'hexa', role: 'player' }],
      ['role is unknown', { ...claims, role: 'root' }],
    ])('should_return_null_when_signed_payload_is_not_valid_claims (%s)', async (_c, payload) => {
      // Arrange
      const token = await verifier.signAsync(payload);

      // Act
      const verified = await new JwtTokenService(secret).verify(token);

      // Assert
      expect(verified).toBeNull();
    });
  });
});

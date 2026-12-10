import { FakePasswordHasher } from '../../../tests/support/doubles/fake-password-hasher';
import { FakeTokenService } from '../../../tests/support/doubles/fake-token-service';
import { InMemoryUserRepository } from '../../../tests/support/doubles/in-memory-user.repository';
import { buildUser } from '../../../tests/support/doubles/user.fixture';
import { InvalidCredentialsError, InvalidUserDataError } from '../../domain/user/errors';
import { LoginUseCase } from './login.use-case';

describe('LoginUseCase', () => {
  let users: InMemoryUserRepository;
  let tokens: FakeTokenService;
  let login: LoginUseCase;

  beforeEach(async () => {
    users = new InMemoryUserRepository();
    tokens = new FakeTokenService();
    login = new LoginUseCase(users, new FakePasswordHasher(), tokens);
    await users.save(
      buildUser({
        id: 'user-7',
        username: 'Hexa',
        email: 'hexa@example.com',
        passwordHash: 'hashed:secret123',
      }),
    );
  });

  it('should_return_user_id_and_username_when_credentials_are_valid', async () => {
    // Arrange
    const command = { email: 'hexa@example.com', password: 'secret123' };

    // Act
    const result = await login.execute(command);

    // Assert
    expect(result.userId).toBe('user-7');
    expect(result.username).toBe('Hexa');
  });

  it('should_return_token_with_user_claims_when_credentials_are_valid', async () => {
    // Arrange
    const command = { email: 'hexa@example.com', password: 'secret123' };

    // Act
    const result = await login.execute(command);

    // Assert
    expect(tokens.decode(result.token)).toEqual({
      userId: 'user-7',
      username: 'Hexa',
      role: 'player',
    });
  });

  it('should_log_in_when_email_has_different_case_and_padding', async () => {
    // Arrange
    const command = { email: '  HEXA@Example.com ', password: 'secret123' };

    // Act
    const result = await login.execute(command);

    // Assert
    expect(result.userId).toBe('user-7');
  });

  it('should_throw_invalid_credentials_when_password_is_wrong', async () => {
    // Arrange
    const command = { email: 'hexa@example.com', password: 'wrong-password' };

    // Act
    const attempt = login.execute(command);

    // Assert
    await expect(attempt).rejects.toThrow(InvalidCredentialsError);
  });

  it('should_throw_invalid_credentials_when_email_is_not_registered', async () => {
    // Arrange
    const command = { email: 'nobody@example.com', password: 'secret123' };

    // Act
    const attempt = login.execute(command);

    // Assert
    await expect(attempt).rejects.toThrow(InvalidCredentialsError);
  });

  it('should_throw_invalid_credentials_when_password_is_shorter_than_registration_minimum', async () => {
    // Arrange
    const command = { email: 'hexa@example.com', password: 'short' };

    // Act
    const attempt = login.execute(command);

    // Assert
    await expect(attempt).rejects.toThrow(InvalidCredentialsError);
  });

  it('should_throw_invalid_user_data_when_email_is_malformed', async () => {
    // Arrange
    const command = { email: 'not-an-email', password: 'secret123' };

    // Act
    const attempt = login.execute(command);

    // Assert
    await expect(attempt).rejects.toThrow(InvalidUserDataError);
  });
});

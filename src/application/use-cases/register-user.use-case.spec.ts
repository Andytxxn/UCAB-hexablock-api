import { FakePasswordHasher } from '../../../tests/support/doubles/fake-password-hasher';
import { FakeTokenService } from '../../../tests/support/doubles/fake-token-service';
import { FixedClock } from '../../../tests/support/doubles/fixed-clock';
import { InMemoryUserRepository } from '../../../tests/support/doubles/in-memory-user.repository';
import { SequentialIdGenerator } from '../../../tests/support/doubles/sequential-id-generator';
import { buildUser } from '../../../tests/support/doubles/user.fixture';
import { Email } from '../../domain/user/email';
import {
  EmailAlreadyTakenError,
  InvalidUserDataError,
  UsernameAlreadyTakenError,
} from '../../domain/user/errors';
import { RegisterUserUseCase } from './register-user.use-case';

describe('RegisterUserUseCase', () => {
  const validCommand = { username: 'hexa', email: 'Hexa@Example.com', password: 'secret123' };

  let users: InMemoryUserRepository;
  let hasher: FakePasswordHasher;
  let tokens: FakeTokenService;
  let registerUser: RegisterUserUseCase;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    hasher = new FakePasswordHasher();
    tokens = new FakeTokenService();
    registerUser = new RegisterUserUseCase(
      users,
      hasher,
      tokens,
      new SequentialIdGenerator(),
      new FixedClock(new Date('2026-11-28T10:00:00.000Z')),
    );
  });

  it('should_return_user_id_and_username_when_data_is_valid', async () => {
    // Arrange
    const command = validCommand;

    // Act
    const result = await registerUser.execute(command);

    // Assert
    expect(result.userId).toBe('user-1');
    expect(result.username).toBe('hexa');
  });

  it('should_return_token_for_the_new_player_when_data_is_valid', async () => {
    // Arrange
    const command = validCommand;

    // Act
    const result = await registerUser.execute(command);

    // Assert
    expect(tokens.decode(result.token)).toEqual({
      userId: 'user-1',
      username: 'hexa',
      role: 'player',
    });
  });

  it('should_persist_player_with_hashed_password_and_normalized_email_when_data_is_valid', async () => {
    // Arrange
    const command = validCommand;

    // Act
    await registerUser.execute(command);

    // Assert
    const saved = await users.findByEmail(Email.create('hexa@example.com'));
    expect(saved).not.toBeNull();
    expect(saved!.email.value).toBe('hexa@example.com');
    expect(saved!.role).toBe('player');
    expect(saved!.createdAt).toEqual(new Date('2026-11-28T10:00:00.000Z'));
    expect(saved!.passwordHash).not.toBe('secret123');
    expect(await hasher.verify('secret123', saved!.passwordHash)).toBe(true);
  });

  it('should_throw_email_already_taken_when_email_is_registered_with_different_case', async () => {
    // Arrange
    await users.save(buildUser({ username: 'other', email: 'hexa@example.com' }));

    // Act
    const register = registerUser.execute(validCommand);

    // Assert
    await expect(register).rejects.toThrow(EmailAlreadyTakenError);
  });

  it('should_throw_username_already_taken_when_username_is_taken_with_different_case', async () => {
    // Arrange
    await users.save(buildUser({ username: 'HEXA', email: 'other@example.com' }));

    // Act
    const register = registerUser.execute(validCommand);

    // Assert
    await expect(register).rejects.toThrow(UsernameAlreadyTakenError);
  });

  it.each([
    { field: 'username', invalidValue: 'ab' },
    { field: 'email', invalidValue: 'not-an-email' },
    { field: 'password', invalidValue: 'short' },
  ])(
    'should_throw_invalid_user_data_and_persist_nothing_when_$field_is_invalid',
    async ({ field, invalidValue }) => {
      // Arrange
      const command = { ...validCommand, [field]: invalidValue };

      // Act
      const register = registerUser.execute(command);

      // Assert
      await expect(register).rejects.toThrow(InvalidUserDataError);
      await expect(register).rejects.toMatchObject({ field });
      expect(users.count()).toBe(0);
    },
  );
});

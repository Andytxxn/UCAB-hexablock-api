import { Password } from './password';
import { InvalidUserDataError } from './errors';

describe('Password', () => {
  it.each([8, 128])(
    'should_keep_password_unchanged_when_length_is_at_the_limit (%p characters)',
    (length) => {
      // Arrange
      const raw = 'a'.repeat(length);

      // Act
      const password = Password.create(raw);

      // Assert
      expect(password.value).toBe(raw);
    },
  );

  it('should_keep_spaces_when_password_has_padding', () => {
    // Arrange
    const raw = '  secret pass  ';

    // Act
    const password = Password.create(raw);

    // Assert
    expect(password.value).toBe(raw);
  });

  it.each(['', 'a'.repeat(7), 'a'.repeat(129)])(
    'should_throw_invalid_user_data_when_password_length_is_out_of_range (%p)',
    (raw) => {
      // Arrange
      const create = () => Password.create(raw);

      // Act & Assert
      expect(create).toThrow(InvalidUserDataError);
    },
  );
});

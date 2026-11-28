import { Email } from './email';
import { InvalidUserDataError } from './errors';

describe('Email', () => {
  it('should_store_lowercase_trimmed_value_when_email_has_uppercase_and_padding', () => {
    // Arrange
    const raw = '  Player.One@Example.COM ';

    // Act
    const email = Email.create(raw);

    // Assert
    expect(email.value).toBe('player.one@example.com');
  });

  it.each(['', 'player', 'player@', '@example.com', 'player@example', 'pla yer@example.com'])(
    'should_throw_invalid_user_data_when_email_is_malformed (%p)',
    (raw) => {
      // Arrange
      const create = () => Email.create(raw);

      // Act & Assert
      expect(create).toThrow(InvalidUserDataError);
    },
  );

  it('should_throw_invalid_user_data_when_email_is_longer_than_254_characters', () => {
    // Arrange
    const raw = `${'a'.repeat(243)}@example.com`;

    // Act
    const create = () => Email.create(raw);

    // Assert
    expect(create).toThrow(InvalidUserDataError);
  });
});

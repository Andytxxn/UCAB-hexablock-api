import { Username } from './username';
import { InvalidUserDataError } from './errors';

describe('Username', () => {
  it('should_keep_original_case_when_username_is_valid', () => {
    // Arrange
    const raw = 'Hexa_Player_42';

    // Act
    const username = Username.create(raw);

    // Assert
    expect(username.value).toBe('Hexa_Player_42');
  });

  it('should_store_trimmed_value_when_username_has_padding', () => {
    // Arrange
    const raw = '  hexa ';

    // Act
    const username = Username.create(raw);

    // Assert
    expect(username.value).toBe('hexa');
  });

  it.each(['abc', 'a'.repeat(20)])(
    'should_accept_username_when_length_is_at_the_limit (%p)',
    (raw) => {
      // Arrange
      const create = () => Username.create(raw);

      // Act & Assert
      expect(create).not.toThrow();
    },
  );

  it.each(['', 'ab', 'a'.repeat(21), 'hexa player', 'hexa-player', 'héxa', 'hexa!'])(
    'should_throw_invalid_user_data_when_username_breaks_the_rules (%p)',
    (raw) => {
      // Arrange
      const create = () => Username.create(raw);

      // Act & Assert
      expect(create).toThrow(InvalidUserDataError);
    },
  );
});

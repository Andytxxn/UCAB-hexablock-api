import { isGameId, toGameId } from './game-id';
import { InvalidGameIdError } from './progress-errors';

describe('GameId', () => {
  it('should_create_game_id_when_value_is_kebab_case', () => {
    // Arrange
    const value = 'hexa-lines';

    // Act
    const gameId = toGameId(value);

    // Assert
    expect(gameId).toBe('hexa-lines');
  });

  it.each(['', 'Hexa Lines', 'hexa_lines', 'Hexa-Lines', '-hexa', 'hexa-', 'hexa--lines'])(
    'should_throw_invalid_game_id_when_value_is_not_kebab_case (%p)',
    (value) => {
      // Arrange
      const invalid = value;

      // Act
      const create = () => toGameId(invalid);

      // Assert
      expect(create).toThrow(InvalidGameIdError);
    },
  );

  it.each([
    ['hexa-fit', true],
    ['hexa_fit', false],
  ])('should_tell_whether_value_is_a_game_id_when_checked (%p)', (value, expected) => {
    // Arrange
    const candidate = value;

    // Act
    const result = isGameId(candidate);

    // Assert
    expect(result).toBe(expected);
  });
});

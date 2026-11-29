import { toGameId } from '../../domain/progress/game-id';
import { InvalidGameIdError } from '../../domain/progress/progress-errors';
import { ConfiguredGameCatalog } from './configured-game-catalog';

describe('ConfiguredGameCatalog', () => {
  it.each([
    ['hexa-fit', true],
    ['hexa-merge', false],
  ])('should_tell_whether_game_is_registered_when_asked (%p)', async (gameId, expected) => {
    // Arrange
    const catalog = new ConfiguredGameCatalog(['hexa-lines', 'hexa-fit']);

    // Act
    const exists = await catalog.exists(toGameId(gameId));

    // Assert
    expect(exists).toBe(expected);
  });

  it('should_refuse_to_start_when_a_configured_id_is_not_kebab_case', () => {
    // Arrange
    const ids = ['hexa-lines', 'Hexa Fit'];

    // Act
    const create = () => new ConfiguredGameCatalog(ids);

    // Assert
    expect(create).toThrow(InvalidGameIdError);
  });
});

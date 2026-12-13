import { toGameId } from '../../src/domain/progress/game-id';
import { InvalidGameIdError } from '../../src/domain/progress/progress-errors';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';

const games = [
  { id: 'hexa-lines', hasLevels: false },
  { id: 'hexa-fit', hasLevels: true },
];

describe('Configured games: the catalog the API is started with', () => {
  it.each([
    ['hexa-fit', { id: 'hexa-fit', hasLevels: true }],
    ['hexa-lines', { id: 'hexa-lines', hasLevels: false }],
  ])('should_return_the_configured_game_when_%s_is_registered', async (gameId, expected) => {
    // Arrange
    const catalog = new ConfiguredGameCatalog(games);

    // Act
    const game = await catalog.find(toGameId(gameId));

    // Assert
    expect(game).toEqual(expected);
  });

  it('should_return_null_when_game_is_not_registered', async () => {
    // Arrange
    const catalog = new ConfiguredGameCatalog(games);

    // Act
    const game = await catalog.find(toGameId('hexa-merge'));

    // Assert
    expect(game).toBeNull();
  });

  it('should_refuse_to_start_when_a_configured_id_is_not_kebab_case', () => {
    // Arrange
    const invalid = [...games, { id: 'Hexa Sort', hasLevels: true }];

    // Act
    const create = () => new ConfiguredGameCatalog(invalid);

    // Assert
    expect(create).toThrow(InvalidGameIdError);
  });
});

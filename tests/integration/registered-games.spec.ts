import { REGISTERED_GAMES } from '../../src/main/games';

describe('Registered games: the four variants', () => {
  it('should_register_the_four_variants_when_the_api_starts', () => {
    // Arrange
    const expected = ['hexa-fit', 'hexa-lines', 'hexa-merge', 'hexa-sort'];

    // Act
    const registered = REGISTERED_GAMES.map((game) => game.id).sort();

    // Assert
    expect(registered).toEqual(expected);
  });

  it('should_mark_only_hexa_fit_and_hexa_sort_as_level_based_when_the_api_starts', () => {
    // Arrange
    const expected = ['hexa-fit', 'hexa-sort'];

    // Act
    const levelBased = REGISTERED_GAMES.filter((game) => game.hasLevels)
      .map((game) => game.id)
      .sort();

    // Assert
    expect(levelBased).toEqual(expected);
  });
});

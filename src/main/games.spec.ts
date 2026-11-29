import { REGISTERED_GAMES } from './games';

describe('REGISTERED_GAMES', () => {
  it('should_register_the_four_variants_when_the_api_starts', () => {
    // Arrange
    const expected = ['hexa-fit', 'hexa-lines', 'hexa-merge', 'hexa-sort'];

    // Act
    const registered = [...REGISTERED_GAMES].sort();

    // Assert
    expect(registered).toEqual(expected);
  });
});

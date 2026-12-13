import { LevelsTestAPI } from '../../support/api/levels-test-api';

/* Hexa Fit and Hexa Sort are the level games; Hexa Lines is registered too, but endless. */
describe('Level definitions: listing, reading and saving the levels of a game (API-04, API-05)', () => {
  it('should_list_only_the_levels_of_the_game_by_number_when_several_games_have_levels', async () => {
    // Arrange
    const levels = new LevelsTestAPI()
      .givenALevel('hexa-fit', 2)
      .givenALevel('hexa-sort', 1)
      .givenALevel('hexa-fit', 1);

    // Act
    await levels.whenTheLevelsAreAskedOf('hexa-fit');

    // Assert
    levels.thenTheLevelsListedAre('hexa-fit-1', 'hexa-fit-2');
  });

  it('should_list_no_levels_when_the_game_has_none_yet', async () => {
    // Arrange
    const levels = new LevelsTestAPI().givenALevel('hexa-fit', 1);

    // Act
    await levels.whenTheLevelsAreAskedOf('hexa-sort');

    // Assert
    levels.thenTheLevelsListedAre();
  });

  it.each([
    { game: 'a_game_that_is_not_registered', id: 'hexa-chess' },
    { game: 'an_endless_game', id: 'hexa-lines' },
    { game: 'an_id_that_is_not_a_game_id', id: 'Hexa Fit' },
  ])('should_report_the_game_as_not_found_when_the_levels_are_asked_of_$game', async ({ id }) => {
    // Arrange
    const levels = new LevelsTestAPI();

    // Act
    await levels.whenTheLevelsAreAskedOf(id);

    // Assert
    levels.thenTheGameIsNotFound();
  });

  it('should_give_the_level_when_the_game_has_one_with_that_number', async () => {
    // Arrange
    const levels = new LevelsTestAPI().givenALevel('hexa-fit', 3, {
      difficulty: 'medium',
      data: { figure: [[0, 0]], parMoves: 1 },
    });

    // Act
    await levels.whenLevelIsAsked('hexa-fit', 3);

    // Assert
    levels.thenTheLevelGivenIs({
      id: 'hexa-fit-3',
      gameId: 'hexa-fit',
      number: 3,
      difficulty: 'medium',
      data: { figure: [[0, 0]], parMoves: 1 },
    });
  });

  it('should_report_the_level_as_not_found_when_the_game_has_none_with_that_number', async () => {
    // Arrange
    const levels = new LevelsTestAPI().givenALevel('hexa-fit', 1);

    // Act
    await levels.whenLevelIsAsked('hexa-fit', 2);

    // Assert
    levels.thenTheLevelIsNotFound();
  });

  it('should_refuse_the_number_when_a_level_below_1_is_asked', async () => {
    // Arrange
    const levels = new LevelsTestAPI();

    // Act
    await levels.whenLevelIsAsked('hexa-fit', 0);

    // Assert
    levels.thenTheLevelIsRefused();
  });

  it.each([
    { game: 'a_game_that_is_not_registered', id: 'hexa-chess' },
    { game: 'an_endless_game', id: 'hexa-lines' },
  ])('should_report_the_game_as_not_found_when_a_level_is_asked_of_$game', async ({ id }) => {
    // Arrange
    const levels = new LevelsTestAPI();

    // Act
    await levels.whenLevelIsAsked(id, 1);

    // Assert
    levels.thenTheGameIsNotFound();
  });

  it('should_create_the_level_and_give_it_back_when_its_number_is_new', async () => {
    // Arrange
    const levels = new LevelsTestAPI();

    // Act
    await levels.whenLevelIsSaved('hexa-sort', 4, { difficulty: 'hard', data: { goals: 5 } });

    // Assert
    levels.thenTheLevelWas('created').thenTheLevelGivenIs({
      id: 'hexa-sort-4',
      gameId: 'hexa-sort',
      number: 4,
      difficulty: 'hard',
      data: { goals: 5 },
    });
    await levels.thenTheLevelStoredIs('hexa-sort', 4, { difficulty: 'hard', data: { goals: 5 } });
  });

  it('should_replace_the_level_when_one_with_that_number_exists', async () => {
    // Arrange
    const levels = new LevelsTestAPI().givenALevel('hexa-sort', 4, {
      difficulty: 'easy',
      data: { goals: 1 },
    });

    // Act
    await levels.whenLevelIsSaved('hexa-sort', 4, { difficulty: 'hard', data: { goals: 5 } });

    // Assert
    levels.thenTheLevelWas('replaced');
    await levels.thenTheLevelStoredIs('hexa-sort', 4, { difficulty: 'hard', data: { goals: 5 } });
  });

  it('should_refuse_the_level_and_store_nothing_when_it_breaks_the_rules_of_a_level', async () => {
    // Arrange
    const levels = new LevelsTestAPI();

    // Act
    await levels.whenLevelIsSaved('hexa-sort', 4, { difficulty: 'impossible', data: { goals: 5 } });

    // Assert
    levels.thenTheLevelIsRefused();
    await levels.thenTheGameHasNoLevelsStored('hexa-sort');
  });

  it.each([
    { game: 'a_game_that_is_not_registered', id: 'hexa-chess' },
    { game: 'an_endless_game', id: 'hexa-lines' },
  ])('should_report_the_game_as_not_found_when_a_level_is_saved_for_$game', async ({ id }) => {
    // Arrange
    const levels = new LevelsTestAPI();

    // Act
    await levels.whenLevelIsSaved(id, 1, { difficulty: 'easy', data: {} });

    // Assert
    levels.thenTheGameIsNotFound();
  });
});

import { LevelDefinitionTestAPI } from '../../support/api/level-definition-test-api';

describe('Level definition: the common part of a level and the section of its game (API-04, API-05)', () => {
  it('should_take_its_id_from_the_game_and_the_number_when_a_level_is_defined', () => {
    // Arrange
    const level = new LevelDefinitionTestAPI();

    // Act
    level.whenALevelIsDefinedWith({
      game: 'hexa-sort',
      number: 7,
      difficulty: 'hard',
      data: { goals: 4, colors: ['red', 'blue'] },
    });

    // Assert
    level.thenTheLevelIs({
      id: 'hexa-sort-7',
      gameId: 'hexa-sort',
      number: 7,
      difficulty: 'hard',
      data: { goals: 4, colors: ['red', 'blue'] },
    });
  });

  it.each(['easy', 'medium', 'hard'])(
    'should_accept_the_level_when_its_difficulty_is_%s',
    (difficulty) => {
      // Arrange
      const level = new LevelDefinitionTestAPI();

      // Act
      level.whenALevelIsDefinedWith({ difficulty });

      // Assert
      level.thenTheLevelIsAccepted();
    },
  );

  it('should_accept_the_level_when_the_section_of_its_game_is_an_empty_object', () => {
    // Arrange
    const level = new LevelDefinitionTestAPI();

    // Act
    level.whenALevelIsDefinedWith({ data: {} });

    // Assert
    level.thenTheLevelIsAccepted().thenTheDataOfTheLevelIs({});
  });

  it('should_keep_the_data_it_was_defined_with_when_the_caller_changes_what_it_sent', () => {
    // Arrange
    const level = new LevelDefinitionTestAPI();

    // Act
    level.whenTheCallerChangesTheDataItSentAfterDefiningTheLevel();

    // Assert
    level.thenTheDataOfTheLevelIs({ goals: 3 });
  });

  it.each([
    { problem: 'its_number_is_0', level: { number: 0 } },
    { problem: 'its_number_is_negative', level: { number: -1 } },
    { problem: 'its_number_is_not_a_whole_number', level: { number: 1.5 } },
    { problem: 'its_difficulty_is_unknown', level: { difficulty: 'impossible' } },
    { problem: 'its_data_is_a_list', level: { data: [1, 2] } },
    { problem: 'its_data_is_a_text', level: { data: 'goals: 3' } },
    { problem: 'its_data_is_null', level: { data: null } },
  ])('should_refuse_the_level_when_$problem', ({ level: invalid }) => {
    // Arrange
    const level = new LevelDefinitionTestAPI();

    // Act
    level.whenALevelIsDefinedWith(invalid);

    // Assert
    level.thenTheLevelIsRefused();
  });
});

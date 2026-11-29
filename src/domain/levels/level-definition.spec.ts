import { toGameId } from '../progress/game-id';
import { LevelDefinition, LevelDefinitionProps } from './level-definition';
import { InvalidLevelError } from './level-errors';

const FIT = toGameId('hexa-fit');

const valid: LevelDefinitionProps = {
  gameId: FIT,
  number: 3,
  difficulty: 'medium',
  data: { figure: [{ q: 0, r: 0 }], pieces: [['a']] },
};

/** Public values of a level, so results can be compared with toEqual. */
const view = (level: LevelDefinition) => ({
  id: level.id,
  gameId: level.gameId,
  number: level.number,
  difficulty: level.difficulty,
  data: level.data,
});

describe('LevelDefinition', () => {
  it('should_create_level_with_id_derived_from_game_and_number_when_values_are_valid', () => {
    // Arrange
    const props = valid;

    // Act
    const level = LevelDefinition.create(props);

    // Assert
    expect(view(level)).toEqual({
      id: 'hexa-fit-3',
      gameId: 'hexa-fit',
      number: 3,
      difficulty: 'medium',
      data: { figure: [{ q: 0, r: 0 }], pieces: [['a']] },
    });
  });

  it.each(['easy', 'medium', 'hard'])('should_accept_difficulty_when_it_is_%s', (difficulty) => {
    // Arrange
    const props = { ...valid, difficulty };

    // Act
    const level = LevelDefinition.create(props);

    // Assert
    expect(level.difficulty).toBe(difficulty);
  });

  it('should_accept_an_empty_object_as_data_when_the_variant_needs_no_fields', () => {
    // Arrange
    const props = { ...valid, data: {} };

    // Act
    const level = LevelDefinition.create(props);

    // Assert
    expect(level.data).toEqual({});
  });

  it('should_not_change_when_the_caller_mutates_the_data_it_passed', () => {
    // Arrange
    const data = { goals: 3 };
    const level = LevelDefinition.create({ ...valid, data });

    // Act
    data.goals = 99;

    // Assert
    expect(level.data).toEqual({ goals: 3 });
  });

  it.each([
    { field: 'level number 0', props: { ...valid, number: 0 } },
    { field: 'fractional level number', props: { ...valid, number: 2.5 } },
    { field: 'unknown difficulty', props: { ...valid, difficulty: 'extreme' } },
    { field: 'difficulty in another case', props: { ...valid, difficulty: 'Easy' } },
    { field: 'null data', props: { ...valid, data: null } },
    { field: 'array data', props: { ...valid, data: [1, 2] } },
    { field: 'string data', props: { ...valid, data: 'figure' } },
    { field: 'number data', props: { ...valid, data: 7 } },
  ])('should_throw_invalid_level_when_values_are_invalid ($field)', ({ props }) => {
    // Arrange
    const invalid = props;

    // Act
    const create = () => LevelDefinition.create(invalid);

    // Assert
    expect(create).toThrow(InvalidLevelError);
  });
});

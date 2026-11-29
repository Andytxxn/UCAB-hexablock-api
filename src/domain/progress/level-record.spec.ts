import { LevelRecord, LevelRecordProps } from './level-record';
import { InvalidProgressError } from './progress-errors';

/** Public values of a record, so results can be compared with toEqual. */
const view = (r: LevelRecord): LevelRecordProps => ({
  number: r.number,
  stars: r.stars,
  bestScore: r.bestScore,
  completed: r.completed,
});

const valid = { number: 1, stars: 2, bestScore: 500, completed: false };

describe('LevelRecord', () => {
  it('should_create_record_with_given_values_when_values_are_valid', () => {
    // Arrange
    const props = { number: 15, stars: 3, bestScore: 0, completed: true };

    // Act
    const record = LevelRecord.create(props);

    // Assert
    expect(view(record)).toEqual(props);
  });

  it.each([
    { field: 'level number 0', props: { ...valid, number: 0 } },
    { field: 'fractional level number', props: { ...valid, number: 1.5 } },
    { field: 'stars below 0', props: { ...valid, stars: -1 } },
    { field: 'stars above 3', props: { ...valid, stars: 4 } },
    { field: 'fractional stars', props: { ...valid, stars: 1.5 } },
    { field: 'negative best score', props: { ...valid, bestScore: -1 } },
    { field: 'fractional best score', props: { ...valid, bestScore: 10.5 } },
  ])('should_throw_invalid_progress_when_values_are_invalid ($field)', ({ props }) => {
    // Arrange
    const invalid = props;

    // Act
    const create = () => LevelRecord.create(invalid);

    // Assert
    expect(create).toThrow(InvalidProgressError);
  });

  it('should_keep_highest_stars_and_score_and_completed_when_merging_same_level', () => {
    // Arrange
    const local = LevelRecord.create({ number: 4, stars: 3, bestScore: 500, completed: false });
    const remote = LevelRecord.create({ number: 4, stars: 1, bestScore: 900, completed: true });

    // Act
    const merged = local.merge(remote);

    // Assert
    expect(view(merged)).toEqual({ number: 4, stars: 3, bestScore: 900, completed: true });
  });
});

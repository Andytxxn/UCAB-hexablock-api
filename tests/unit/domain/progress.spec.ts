import { ProgressTestAPI } from '../../support/api/progress-test-api';

/*
 * A progress is written as the API sends it: a high score and one record per level played, each with the
 * level number, the stars (0 to 3), the best score and whether the level was completed.
 */
describe('Progress of a player in a game, and the merge that resolves a sync (API-02, API-03)', () => {
  it('should_list_the_records_by_level_when_they_come_unordered', () => {
    // Arrange
    const progress = new ProgressTestAPI();

    // Act
    progress.whenAProgressIsCreatedWith({
      highScore: 0,
      records: [
        { number: 3, stars: 1, bestScore: 100, completed: true },
        { number: 1, stars: 2, bestScore: 200, completed: true },
      ],
    });

    // Assert
    progress.thenTheProgressIs({
      highScore: 0,
      records: [
        { number: 1, stars: 2, bestScore: 200, completed: true },
        { number: 3, stars: 1, bestScore: 100, completed: true },
      ],
    });
  });

  it('should_have_no_high_score_and_no_records_when_the_progress_is_empty', () => {
    // Arrange
    const progress = new ProgressTestAPI();

    // Act
    progress.whenAnEmptyProgressIsCreated();

    // Assert
    progress.thenTheProgressIs({ highScore: 0, records: [] });
  });

  // prettier-ignore
  it.each([
    { problem: 'the_high_score_is_negative', data: { highScore: -1, records: [] } },
    { problem: 'the_high_score_is_not_a_whole_number', data: { highScore: 1.5, records: [] } },
    { problem: 'a_level_has_two_records', data: { highScore: 0, records: [
      { number: 1, stars: 1, bestScore: 10, completed: true },
      { number: 1, stars: 2, bestScore: 20, completed: true },
    ] } },
    { problem: 'a_level_number_is_below_1', data: { highScore: 0, records: [{ number: 0, stars: 1, bestScore: 10, completed: true }] } },
    { problem: 'a_level_number_is_not_a_whole_number', data: { highScore: 0, records: [{ number: 1.5, stars: 1, bestScore: 10, completed: true }] } },
    { problem: 'a_record_has_more_than_3_stars', data: { highScore: 0, records: [{ number: 1, stars: 4, bestScore: 10, completed: true }] } },
    { problem: 'a_record_has_negative_stars', data: { highScore: 0, records: [{ number: 1, stars: -1, bestScore: 10, completed: true }] } },
    { problem: 'a_best_score_is_negative', data: { highScore: 0, records: [{ number: 1, stars: 1, bestScore: -10, completed: true }] } },
    { problem: 'a_best_score_is_not_a_whole_number', data: { highScore: 0, records: [{ number: 1, stars: 1, bestScore: 0.5, completed: true }] } },
  ])('should_refuse_the_progress_when_$problem', ({ data }) => {
    // Arrange
    const progress = new ProgressTestAPI();

    // Act
    progress.whenAProgressIsCreatedWith(data);

    // Assert
    progress.thenTheProgressIsRefused();
  });

  it('should_keep_the_highest_high_score_when_two_progresses_are_merged', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({ highScore: 300, records: [] });

    // Act
    progress.whenItIsMergedWith({ highScore: 500, records: [] });

    // Assert
    progress.thenTheProgressIs({ highScore: 500, records: [] });
  });

  it('should_keep_the_highest_stars_and_the_highest_best_score_when_a_level_is_on_both_sides', () => {
    // Arrange: one side has more stars, the other a better score
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 0,
      records: [{ number: 1, stars: 3, bestScore: 100, completed: true }],
    });

    // Act
    progress.whenItIsMergedWith({
      highScore: 0,
      records: [{ number: 1, stars: 1, bestScore: 900, completed: true }],
    });

    // Assert
    progress.thenTheProgressIs({
      highScore: 0,
      records: [{ number: 1, stars: 3, bestScore: 900, completed: true }],
    });
  });

  it('should_mark_the_level_completed_when_it_is_completed_on_either_side', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 0,
      records: [{ number: 1, stars: 0, bestScore: 50, completed: false }],
    });

    // Act
    progress.whenItIsMergedWith({
      highScore: 0,
      records: [{ number: 1, stars: 0, bestScore: 50, completed: true }],
    });

    // Assert
    progress.thenTheProgressIs({
      highScore: 0,
      records: [{ number: 1, stars: 0, bestScore: 50, completed: true }],
    });
  });

  it('should_keep_the_level_when_it_is_on_one_side_only', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 0,
      records: [{ number: 1, stars: 1, bestScore: 100, completed: true }],
    });

    // Act
    progress.whenItIsMergedWith({
      highScore: 0,
      records: [{ number: 2, stars: 2, bestScore: 200, completed: true }],
    });

    // Assert
    progress.thenTheProgressIs({
      highScore: 0,
      records: [
        { number: 1, stars: 1, bestScore: 100, completed: true },
        { number: 2, stars: 2, bestScore: 200, completed: true },
      ],
    });
  });

  it('should_not_change_the_progress_when_it_is_merged_with_an_empty_one', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 300,
      records: [{ number: 1, stars: 1, bestScore: 100, completed: true }],
    });

    // Act
    progress.whenItIsMergedWithAnEmptyProgress();

    // Assert
    progress.thenTheProgressIs({
      highScore: 300,
      records: [{ number: 1, stars: 1, bestScore: 100, completed: true }],
    });
  });

  it('should_give_the_progress_itself_when_an_empty_one_is_merged_with_it', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 300,
      records: [{ number: 1, stars: 1, bestScore: 100, completed: true }],
    });

    // Act
    progress.whenAnEmptyProgressIsMergedWithIt();

    // Assert
    progress.thenTheProgressIs({
      highScore: 300,
      records: [{ number: 1, stars: 1, bestScore: 100, completed: true }],
    });
  });

  it('should_give_the_same_result_when_the_two_sides_are_swapped', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 300,
      records: [{ number: 1, stars: 3, bestScore: 100, completed: false }],
    });

    // Act
    progress.whenItIsMergedWith({
      highScore: 500,
      records: [
        { number: 1, stars: 1, bestScore: 900, completed: true },
        { number: 2, stars: 2, bestScore: 200, completed: true },
      ],
    });

    // Assert
    progress.thenTheResultIsTheSameTheOtherWayRound();
  });

  it('should_not_change_the_result_when_the_same_progress_is_merged_again', () => {
    // Arrange: a device that syncs the same progress twice
    const fromTheDevice = {
      highScore: 500,
      records: [{ number: 1, stars: 1, bestScore: 900, completed: true }],
    };
    const progress = new ProgressTestAPI()
      .givenAProgressOf({
        highScore: 300,
        records: [{ number: 1, stars: 3, bestScore: 100, completed: false }],
      })
      .givenItWasAlreadyMergedWith(fromTheDevice);

    // Act
    progress.whenItIsMergedWith(fromTheDevice);

    // Assert
    progress.thenTheProgressIs({
      highScore: 500,
      records: [{ number: 1, stars: 3, bestScore: 900, completed: true }],
    });
  });

  it('should_refuse_the_merge_when_the_two_progresses_are_of_different_games', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({ highScore: 300, records: [] });

    // Act
    progress.whenItIsMergedWithTheProgressOfAnotherGame();

    // Assert
    progress.thenTheMergeIsRefused();
  });

  it('should_find_the_record_when_the_level_was_played', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 0,
      records: [{ number: 2, stars: 2, bestScore: 200, completed: true }],
    });

    // Act
    progress.whenTheRecordOfLevelIsAsked(2);

    // Assert
    progress.thenTheRecordIs({ number: 2, stars: 2, bestScore: 200, completed: true });
  });

  it('should_find_no_record_when_the_level_was_never_played', () => {
    // Arrange
    const progress = new ProgressTestAPI().givenAProgressOf({
      highScore: 0,
      records: [{ number: 2, stars: 2, bestScore: 200, completed: true }],
    });

    // Act
    progress.whenTheRecordOfLevelIsAsked(1);

    // Assert
    progress.thenThereIsNoRecord();
  });
});

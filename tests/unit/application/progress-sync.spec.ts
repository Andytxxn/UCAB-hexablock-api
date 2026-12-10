import { ProgressSyncTestAPI } from '../../support/api/progress-sync-test-api';

const LEVEL_1_DONE = { number: 1, stars: 2, bestScore: 200, completed: true };

/* The registered games are Hexa Lines (endless) and Hexa Fit (levels). */
describe('Progress on the backend: reading it and syncing what a device sends (API-02, API-03)', () => {
  it('should_give_an_empty_progress_when_the_player_never_synced_the_game', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI();

    // Act
    await progress.whenThePlayerAsksForTheProgressOf('hexa-lines');

    // Assert
    progress.thenTheAnswerIs('hexa-lines', { highScore: 0, records: [] });
  });

  it('should_give_the_stored_progress_when_the_player_synced_the_game', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI().givenThePlayerHasStored('hexa-fit', {
      highScore: 0,
      records: [LEVEL_1_DONE],
    });

    // Act
    await progress.whenThePlayerAsksForTheProgressOf('hexa-fit');

    // Assert
    progress.thenTheAnswerIs('hexa-fit', { highScore: 0, records: [LEVEL_1_DONE] });
  });

  it('should_give_an_empty_progress_when_only_another_player_synced_the_game', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI().givenAnotherPlayerHasStored('hexa-lines', {
      highScore: 900,
      records: [],
    });

    // Act
    await progress.whenThePlayerAsksForTheProgressOf('hexa-lines');

    // Assert
    progress.thenTheAnswerIs('hexa-lines', { highScore: 0, records: [] });
  });

  it.each([
    { game: 'a_game_that_is_not_registered', id: 'hexa-chess' },
    { game: 'an_id_that_is_not_a_game_id', id: 'Hexa Lines' },
  ])('should_report_the_game_as_not_found_when_the_player_asks_for_$game', async ({ id }) => {
    // Arrange
    const progress = new ProgressSyncTestAPI();

    // Act
    await progress.whenThePlayerAsksForTheProgressOf(id);

    // Assert
    progress.thenTheGameIsNotFound();
  });

  it('should_store_the_progress_of_the_device_when_nothing_was_stored', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI();

    // Act
    await progress.whenThePlayerSyncs('hexa-lines', { highScore: 500, records: [] });

    // Assert
    progress.thenTheAnswerIs('hexa-lines', { highScore: 500, records: [] });
    await progress.thenTheProgressStoredIs('hexa-lines', { highScore: 500, records: [] });
  });

  it('should_store_the_merge_when_the_player_already_had_progress', async () => {
    // Arrange: the backend has more stars on level 1; the device has a better score and a level 2
    const progress = new ProgressSyncTestAPI().givenThePlayerHasStored('hexa-fit', {
      highScore: 0,
      records: [{ number: 1, stars: 3, bestScore: 100, completed: true }],
    });

    // Act
    await progress.whenThePlayerSyncs('hexa-fit', {
      highScore: 0,
      records: [
        { number: 1, stars: 1, bestScore: 900, completed: true },
        { number: 2, stars: 2, bestScore: 200, completed: false },
      ],
    });

    // Assert
    const merged = {
      highScore: 0,
      records: [
        { number: 1, stars: 3, bestScore: 900, completed: true },
        { number: 2, stars: 2, bestScore: 200, completed: false },
      ],
    };
    progress.thenTheAnswerIs('hexa-fit', merged);
    await progress.thenTheProgressStoredIs('hexa-fit', merged);
  });

  it('should_give_the_same_progress_when_the_same_sync_is_repeated', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI().givenThePlayerHasStored('hexa-lines', {
      highScore: 500,
      records: [],
    });

    // Act
    await progress.whenThePlayerSyncs('hexa-lines', { highScore: 500, records: [] });

    // Assert
    progress.thenTheAnswerIs('hexa-lines', { highScore: 500, records: [] });
  });

  it('should_accept_the_progress_when_it_names_the_game_it_is_synced_as', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI();

    // Act
    await progress.whenThePlayerSyncs('hexa-lines', { highScore: 500, records: [] }, 'hexa-lines');

    // Assert
    progress.thenTheAnswerIs('hexa-lines', { highScore: 500, records: [] });
  });

  it.each([
    { game: 'a_game_that_is_not_registered', id: 'hexa-chess' },
    { game: 'an_id_that_is_not_a_game_id', id: 'Hexa Lines' },
  ])(
    'should_report_the_game_as_not_found_and_store_nothing_when_the_player_syncs_$game',
    async ({ id }) => {
      // Arrange
      const progress = new ProgressSyncTestAPI();

      // Act
      await progress.whenThePlayerSyncs(id, { highScore: 500, records: [] });

      // Assert
      progress.thenTheGameIsNotFound().thenNothingIsStored();
    },
  );

  // prettier-ignore
  it.each([
    { problem: 'it_names_another_game', data: { highScore: 500, records: [] }, namedAs: 'hexa-lines' },
    { problem: 'its_high_score_is_negative', data: { highScore: -1, records: [] }, namedAs: undefined },
    { problem: 'a_level_has_two_records', data: { highScore: 0, records: [LEVEL_1_DONE, LEVEL_1_DONE] }, namedAs: undefined },
    { problem: 'a_record_has_more_than_3_stars', data: { highScore: 0, records: [{ ...LEVEL_1_DONE, stars: 4 }] }, namedAs: undefined },
  ])('should_refuse_the_progress_and_store_nothing_when_$problem', async ({ data, namedAs }) => {
    // Arrange
    const progress = new ProgressSyncTestAPI();

    // Act
    await progress.whenThePlayerSyncs('hexa-fit', data, namedAs);

    // Assert
    progress.thenTheProgressIsRefused().thenNothingIsStored();
  });
});

import { LeaderboardTestAPI } from '../../support/api/leaderboard-test-api';

/* The registered games are Hexa Lines (endless) and Hexa Fit (levels). */
describe('Leaderboards: the best players of a game or of one of its levels (API-06)', () => {
  it('should_rank_the_players_by_their_high_score_when_the_game_is_endless', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI()
      .givenThePlayerSynced('luis', 'hexa-lines', { highScore: 200, records: [] })
      .givenThePlayerSynced('ana', 'hexa-lines', { highScore: 300, records: [] });

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-lines');

    // Assert
    leaderboard.thenTheRankingIs([1, 'ana', 300], [2, 'luis', 200]);
  });

  it('should_rank_the_players_by_their_best_score_on_the_level_when_a_level_is_asked', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI()
      .givenThePlayerSynced('ana', 'hexa-fit', {
        highScore: 0,
        records: [
          { number: 1, stars: 3, bestScore: 900, completed: true },
          { number: 2, stars: 1, bestScore: 100, completed: true },
        ],
      })
      .givenThePlayerSynced('luis', 'hexa-fit', {
        highScore: 0,
        records: [{ number: 2, stars: 2, bestScore: 400, completed: true }],
      });

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-fit', { level: 2 });

    // Assert
    leaderboard.thenTheRankingIs([1, 'luis', 400], [2, 'ana', 100]);
  });

  it('should_rank_the_players_by_the_sum_of_their_best_scores_when_a_level_game_is_asked_without_a_level', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI()
      .givenThePlayerSynced('ana', 'hexa-fit', {
        highScore: 0,
        records: [
          { number: 1, stars: 3, bestScore: 900, completed: true },
          { number: 2, stars: 1, bestScore: 100, completed: true },
        ],
      })
      .givenThePlayerSynced('luis', 'hexa-fit', {
        highScore: 0,
        records: [{ number: 2, stars: 2, bestScore: 400, completed: true }],
      });

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-fit');

    // Assert: 900 + 100 against 400
    leaderboard.thenTheRankingIs([1, 'ana', 1000], [2, 'luis', 400]);
  });

  it('should_share_the_rank_when_two_players_tie', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI()
      .givenThePlayerSynced('luis', 'hexa-lines', { highScore: 300, records: [] })
      .givenThePlayerSynced('ana', 'hexa-lines', { highScore: 300, records: [] })
      .givenThePlayerSynced('eva', 'hexa-lines', { highScore: 100, records: [] });

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-lines');

    // Assert
    leaderboard.thenTheRankingIs([1, 'ana', 300], [1, 'luis', 300], [3, 'eva', 100]);
  });

  it('should_list_only_the_players_of_the_game_asked_when_others_scored_in_another_game', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI()
      .givenThePlayerSynced('ana', 'hexa-lines', { highScore: 300, records: [] })
      .givenThePlayerSynced('luis', 'hexa-fit', {
        highScore: 0,
        records: [{ number: 1, stars: 1, bestScore: 500, completed: true }],
      });

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-lines');

    // Assert
    leaderboard.thenTheRankingIs([1, 'ana', 300]);
  });

  it('should_list_the_best_ten_when_no_limit_is_given', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI().givenPlayersWithHighScoresIn('hexa-lines', 12);

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-lines');

    // Assert
    leaderboard.thenThePlayersRankedAre(
      'player01',
      'player02',
      'player03',
      'player04',
      'player05',
      'player06',
      'player07',
      'player08',
      'player09',
      'player10',
    );
  });

  it('should_list_no_more_players_than_the_limit_when_a_limit_is_given', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI().givenPlayersWithHighScoresIn('hexa-lines', 12);

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-lines', { limit: 3 });

    // Assert
    leaderboard.thenThePlayersRankedAre('player01', 'player02', 'player03');
  });

  it('should_be_empty_when_nobody_has_a_score_on_the_level', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI().givenThePlayerSynced('ana', 'hexa-fit', {
      highScore: 0,
      records: [{ number: 1, stars: 3, bestScore: 900, completed: true }],
    });

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-fit', { level: 7 });

    // Assert
    leaderboard.thenTheRankingIsEmpty();
  });

  it.each([
    { problem: 'a_level_is_asked_of_an_endless_game', game: 'hexa-lines', query: { level: 1 } },
    { problem: 'the_level_is_0', game: 'hexa-fit', query: { level: 0 } },
    { problem: 'the_level_is_not_a_whole_number', game: 'hexa-fit', query: { level: 1.5 } },
    { problem: 'the_limit_is_0', game: 'hexa-lines', query: { limit: 0 } },
    { problem: 'the_limit_is_above_100', game: 'hexa-lines', query: { limit: 101 } },
    { problem: 'the_limit_is_not_a_whole_number', game: 'hexa-lines', query: { limit: 2.5 } },
  ])('should_refuse_the_query_when_$problem', async ({ game, query }) => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI();

    // Act
    await leaderboard.whenTheLeaderboardIsAsked(game, query);

    // Assert
    leaderboard.thenTheQueryIsRefused();
  });

  it('should_accept_a_limit_of_100_when_it_is_asked', async () => {
    // Arrange
    const leaderboard = new LeaderboardTestAPI().givenPlayersWithHighScoresIn('hexa-lines', 2);

    // Act
    await leaderboard.whenTheLeaderboardIsAsked('hexa-lines', { limit: 100 });

    // Assert
    leaderboard.thenThePlayersRankedAre('player01', 'player02');
  });

  it.each([
    { game: 'a_game_that_is_not_registered', id: 'hexa-chess' },
    { game: 'an_id_that_is_not_a_game_id', id: 'Hexa Lines' },
  ])(
    'should_report_the_game_as_not_found_when_the_leaderboard_is_asked_of_$game',
    async ({ id }) => {
      // Arrange
      const leaderboard = new LeaderboardTestAPI();

      // Act
      await leaderboard.whenTheLeaderboardIsAsked(id);

      // Assert
      leaderboard.thenTheGameIsNotFound();
    },
  );
});

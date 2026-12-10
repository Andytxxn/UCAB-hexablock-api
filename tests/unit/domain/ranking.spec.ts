import { RankingTestAPI } from '../../support/api/ranking-test-api';

describe('Ranking: how scores become the rows of a leaderboard (API-06)', () => {
  it('should_number_the_players_from_1_by_descending_score_when_the_scores_differ', () => {
    // Arrange
    const leaderboard = new RankingTestAPI().givenTheScores(
      ['luis', 200],
      ['ana', 300],
      ['eva', 100],
    );

    // Act
    leaderboard.whenThePlayersAreRanked();

    // Assert
    leaderboard.thenTheRankingIs([1, 'ana', 300], [2, 'luis', 200], [3, 'eva', 100]);
  });

  it('should_share_the_rank_and_skip_the_next_one_when_two_players_tie', () => {
    // Arrange
    const leaderboard = new RankingTestAPI().givenTheScores(
      ['ana', 300],
      ['eva', 200],
      ['luis', 200],
      ['zoe', 100],
    );

    // Act
    leaderboard.whenThePlayersAreRanked();

    // Assert: 1, 2, 2, 4
    leaderboard.thenTheRankingIs(
      [1, 'ana', 300],
      [2, 'eva', 200],
      [2, 'luis', 200],
      [4, 'zoe', 100],
    );
  });

  it('should_list_tied_players_by_username_ignoring_case_when_their_scores_tie', () => {
    // Arrange
    const leaderboard = new RankingTestAPI().givenTheScores(
      ['bob', 200],
      ['Carl', 200],
      ['Ana', 200],
    );

    // Act
    leaderboard.whenThePlayersAreRanked();

    // Assert
    leaderboard.thenTheRankingIs([1, 'Ana', 200], [1, 'bob', 200], [1, 'Carl', 200]);
  });

  it('should_be_empty_when_nobody_has_a_score', () => {
    // Arrange
    const leaderboard = new RankingTestAPI();

    // Act
    leaderboard.whenThePlayersAreRanked();

    // Assert
    leaderboard.thenTheRankingIsEmpty();
  });
});

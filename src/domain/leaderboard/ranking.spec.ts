import { rankScores } from './ranking';

describe('rankScores', () => {
  it('should_number_ranks_from_one_by_descending_score_when_scores_differ', () => {
    // Arrange
    const scores = [
      { username: 'ana', score: 300 },
      { username: 'bob', score: 900 },
      { username: 'eve', score: 500 },
    ];

    // Act
    const entries = rankScores(scores);

    // Assert
    expect(entries).toEqual([
      { rank: 1, username: 'bob', score: 900 },
      { rank: 2, username: 'eve', score: 500 },
      { rank: 3, username: 'ana', score: 300 },
    ]);
  });

  it('should_share_the_rank_and_skip_the_next_ones_when_scores_tie', () => {
    // Arrange
    const scores = [
      { username: 'ana', score: 900 },
      { username: 'bob', score: 500 },
      { username: 'eve', score: 500 },
      { username: 'joe', score: 500 },
      { username: 'max', score: 100 },
    ];

    // Act
    const entries = rankScores(scores);

    // Assert
    expect(entries.map((entry) => entry.rank)).toEqual([1, 2, 2, 2, 5]);
  });

  it('should_order_tied_players_by_username_ignoring_case_when_scores_tie', () => {
    // Arrange
    const scores = [
      { username: 'zoe', score: 500 },
      { username: 'Bob', score: 500 },
      { username: 'ana', score: 500 },
    ];

    // Act
    const entries = rankScores(scores);

    // Assert
    expect(entries.map((entry) => entry.username)).toEqual(['ana', 'Bob', 'zoe']);
  });

  it('should_return_an_empty_ranking_when_there_are_no_scores', () => {
    // Arrange
    const scores: { username: string; score: number }[] = [];

    // Act
    const entries = rankScores(scores);

    // Assert
    expect(entries).toEqual([]);
  });
});

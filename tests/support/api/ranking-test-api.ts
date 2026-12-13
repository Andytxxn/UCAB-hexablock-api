import { LeaderboardEntry, PlayerScore, rankScores } from '../../../src/domain/leaderboard/ranking';

/** The score of a player as a test writes it. */
export type Score = readonly [username: string, score: number];
/** A row of a ranking as a test writes it. */
export type Ranked = readonly [rank: number, username: string, score: number];

/** Testing API of the ranking: how the scores of the players become the rows of a leaderboard. */
export class RankingTestAPI {
  private scores: PlayerScore[] = [];
  private ranking: LeaderboardEntry[] = [];

  /** In any order: ranking them is what is tested. */
  givenTheScores(...scores: Score[]): this {
    this.scores = scores.map(([username, score]) => ({ username, score }));
    return this;
  }

  whenThePlayersAreRanked(): this {
    this.ranking = rankScores(this.scores);
    return this;
  }

  /** Every row, from first to last. */
  thenTheRankingIs(...rows: Ranked[]): this {
    expect(this.ranking.map(({ rank, username, score }) => [rank, username, score])).toEqual(rows);
    return this;
  }

  thenTheRankingIsEmpty(): this {
    expect(this.ranking).toEqual([]);
    return this;
  }
}

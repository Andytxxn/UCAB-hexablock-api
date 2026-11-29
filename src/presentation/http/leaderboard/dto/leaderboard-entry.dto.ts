import { LeaderboardEntry } from '../../../../domain/leaderboard/ranking';

/** One row of a leaderboard, as the client's ILeaderboardGateway expects it. */
export class LeaderboardEntryDto {
  rank: number;

  username: string;

  score: number;

  static from({ rank, username, score }: LeaderboardEntry): LeaderboardEntryDto {
    return { rank, username, score };
  }
}

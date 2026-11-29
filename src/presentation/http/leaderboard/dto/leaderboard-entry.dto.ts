import { ApiProperty } from '@nestjs/swagger';
import { LeaderboardEntry } from '../../../../domain/leaderboard/ranking';

/** One row of a leaderboard, as the client's ILeaderboardGateway expects it. */
export class LeaderboardEntryDto {
  @ApiProperty({
    example: 1,
    description:
      'Competition ranking: tied players share a rank and the next ranks are skipped (1, 2, 2, 4)',
  })
  rank: number;

  @ApiProperty({
    example: 'ana',
    description: 'Tied players are listed by username, ignoring case',
  })
  username: string;

  @ApiProperty({
    example: 1500,
    description:
      'High score for endless games; for level-based games, the best score of the level or, without level, the sum of the best scores of all levels',
  })
  score: number;

  static from({ rank, username, score }: LeaderboardEntry): LeaderboardEntryDto {
    return { rank, username, score };
  }
}

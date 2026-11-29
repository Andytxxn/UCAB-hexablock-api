/** What a leaderboard ranks: one player's score in one ranking. */
export interface PlayerScore {
  readonly username: string;
  readonly score: number;
}

/** One row of a leaderboard. Same shape as the client's LeaderboardEntry (ILeaderboardGateway). */
export interface LeaderboardEntry {
  readonly rank: number;
  readonly username: string;
  readonly score: number;
}

/**
 * Orders the scores and numbers them with standard competition ranking ("1224"): tied players share
 * a rank and the ranks after them are skipped. Tied players are listed by username ignoring case,
 * compared character by character, so the order never depends on a locale. Usernames are ASCII and
 * unique ignoring case, so this order is total.
 *
 * The rank of a player is 1 + the number of players with a strictly higher score, all of whom come
 * before it. So ranking only the first N scores of the full ranking gives those N players the same
 * ranks as ranking everyone, and a query can apply the limit before this function runs.
 */
export function rankScores(scores: readonly PlayerScore[]): LeaderboardEntry[] {
  const entries: LeaderboardEntry[] = [];
  for (const { username, score } of [...scores].sort(byScoreThenUsername)) {
    const previous = entries.at(-1);
    const rank = previous?.score === score ? previous.rank : entries.length + 1;
    entries.push({ rank, username, score });
  }
  return entries;
}

function byScoreThenUsername(a: PlayerScore, b: PlayerScore): number {
  if (a.score !== b.score) return b.score - a.score;
  const left = a.username.toLowerCase();
  const right = b.username.toLowerCase();
  return left < right ? -1 : left > right ? 1 : 0;
}

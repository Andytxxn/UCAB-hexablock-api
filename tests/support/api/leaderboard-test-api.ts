import { GetLeaderboardUseCase } from '../../../src/application/use-cases/get-leaderboard.use-case';
import { InvalidLeaderboardQueryError } from '../../../src/domain/leaderboard/leaderboard-errors';
import { LeaderboardEntry } from '../../../src/domain/leaderboard/ranking';
import { GameNotFoundError } from '../../../src/domain/progress/progress-errors';
import { FakeGameCatalog } from '../doubles/fake-game-catalog';
import { InMemoryLeaderboardQuery } from '../doubles/in-memory-leaderboard.query';
import { ProgressData, ProgressMother } from '../mothers/progress-mother';

/** A row of a leaderboard as a test writes it. */
export type Ranked = readonly [rank: number, username: string, score: number];

/**
 * Testing API of the leaderboards (API-06): the best players of a game, or of one level of a level game,
 * from the progress the players synced. The registered games are Hexa Lines (endless) and Hexa Fit
 * (levels); the rankings are read from memory.
 */
export class LeaderboardTestAPI {
  private readonly scores = new InMemoryLeaderboardQuery();
  private ranking: readonly LeaderboardEntry[] = [];
  private error?: unknown;

  givenThePlayerSynced(username: string, game: string, data: ProgressData): this {
    this.scores.withProgress(username, ProgressMother.of(game, data));
    return this;
  }

  /** `player01` with the highest score, `player02` with the next one, and so on. */
  givenPlayersWithHighScoresIn(game: string, players: number): this {
    for (let i = 1; i <= players; i++) {
      const username = `player${String(i).padStart(2, '0')}`;
      this.givenThePlayerSynced(username, game, {
        highScore: (players - i + 1) * 100,
        records: [],
      });
    }
    return this;
  }

  async whenTheLeaderboardIsAsked(
    game: string,
    query: { level?: number; limit?: number } = {},
  ): Promise<this> {
    try {
      this.ranking = await new GetLeaderboardUseCase(new FakeGameCatalog(), this.scores).execute({
        actor: { userId: 'any-player', role: 'player' },
        input: { gameId: game, ...query },
      });
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  /** Every row, from first to last. */
  thenTheRankingIs(...rows: Ranked[]): this {
    expect(this.error).toBeUndefined();
    expect(this.ranking.map(({ rank, username, score }) => [rank, username, score])).toEqual(rows);
    return this;
  }

  thenTheRankingIsEmpty(): this {
    return this.thenTheRankingIs();
  }

  /** The usernames of the rows, from first to last. */
  thenThePlayersRankedAre(...usernames: string[]): this {
    expect(this.ranking.map((entry) => entry.username)).toEqual(usernames);
    return this;
  }

  thenTheQueryIsRefused(): this {
    expect(this.error).toBeInstanceOf(InvalidLeaderboardQueryError);
    return this;
  }

  thenTheGameIsNotFound(): this {
    expect(this.error).toBeInstanceOf(GameNotFoundError);
    return this;
  }
}

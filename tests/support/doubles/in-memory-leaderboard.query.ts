import {
  ILeaderboardQuery,
  ScoreCriterion,
} from '../../../src/application/ports/out/leaderboard-query.port';
import { PlayerScore } from '../../../src/domain/leaderboard/ranking';
import { PlayerProgress } from '../../../src/domain/progress/player-progress';

interface Stored {
  readonly username: string;
  readonly progress: PlayerProgress;
}

/** Follows the ILeaderboardQuery contract over progress kept in memory. */
export class InMemoryLeaderboardQuery implements ILeaderboardQuery {
  private readonly stored: Stored[] = [];

  withProgress(username: string, progress: PlayerProgress): this {
    this.stored.push({ username, progress });
    return this;
  }

  topScores(criterion: ScoreCriterion, limit: number): Promise<PlayerScore[]> {
    const scores = this.stored
      .filter(({ progress }) => progress.gameId === criterion.gameId)
      .map(({ username, progress }) => ({ username, score: scoreOf(progress, criterion) }))
      .filter(({ score }) => score > 0)
      .sort(
        (a, b) =>
          b.score - a.score || (a.username.toLowerCase() < b.username.toLowerCase() ? -1 : 1),
      );
    return Promise.resolve(scores.slice(0, limit));
  }
}

function scoreOf(progress: PlayerProgress, criterion: ScoreCriterion): number {
  switch (criterion.kind) {
    case 'high-score':
      return progress.highScore;
    case 'level':
      return progress.recordFor(criterion.level)?.bestScore ?? 0;
    case 'level-total':
      return progress.records.reduce((sum, record) => sum + record.bestScore, 0);
  }
}

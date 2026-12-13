import { LevelDefinition } from '../../src/domain/levels/level-definition';
import { LevelRecordProps } from '../../src/domain/progress/level-record';
import { PlayerProgress } from '../../src/domain/progress/player-progress';

export interface ProgressView {
  gameId: string;
  highScore: number;
  records: LevelRecordProps[];
}

/** Public values of a progress, so results can be compared with toEqual. */
export function progressView(progress: PlayerProgress): ProgressView {
  return {
    gameId: progress.gameId,
    highScore: progress.highScore,
    records: progress.records.map((r) => ({
      number: r.number,
      stars: r.stars,
      bestScore: r.bestScore,
      completed: r.completed,
    })),
  };
}

/** Public values of a level, so results can be compared with toEqual. */
export const levelView = (level: LevelDefinition) => ({
  id: level.id,
  gameId: level.gameId,
  number: level.number,
  difficulty: level.difficulty,
  data: level.data,
});

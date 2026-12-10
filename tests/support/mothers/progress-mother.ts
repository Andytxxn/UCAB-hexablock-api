import { toGameId } from '../../../src/domain/progress/game-id';
import { LevelRecord, LevelRecordProps } from '../../../src/domain/progress/level-record';
import { PlayerProgress } from '../../../src/domain/progress/player-progress';

/** The progress of a player in one game as a test writes it: the body the API sends and receives. */
export interface ProgressData {
  readonly highScore: number;
  readonly records: readonly LevelRecordProps[];
}

/** Object Mother: the progress of a player in a game, built with the real factories. */
export class ProgressMother {
  static of(game: string, { highScore, records }: ProgressData): PlayerProgress {
    return PlayerProgress.create({
      gameId: toGameId(game),
      highScore,
      records: records.map((record) => LevelRecord.create(record)),
    });
  }

  static empty(game: string): PlayerProgress {
    return PlayerProgress.empty(toGameId(game));
  }
}

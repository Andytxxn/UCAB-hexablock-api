import { PlayerProgress } from '../../../../domain/progress/player-progress';
import { LevelRecordDto } from './level-record.dto';

/** The stored progress of one game, records sorted by level number. */
export class ProgressResponseDto {
  gameId: string;
  highScore: number;
  records: LevelRecordDto[];

  static from(progress: PlayerProgress): ProgressResponseDto {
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
}

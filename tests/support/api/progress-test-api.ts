import { LevelRecordProps } from '../../../src/domain/progress/level-record';
import { PlayerProgress } from '../../../src/domain/progress/player-progress';
import {
  InvalidProgressError,
  ProgressMismatchError,
} from '../../../src/domain/progress/progress-errors';
import { ProgressData, ProgressMother } from '../mothers/progress-mother';
import { progressView } from '../views';

const GAME = 'hexa-fit';
const ANOTHER_GAME = 'hexa-sort';

/**
 * Testing API of a player's progress in one game: what a valid progress is and how two progresses are
 * merged, which is the rule that resolves a sync. A progress is written as the body the API uses:
 * `{ highScore, records: [{ number, stars, bestScore, completed }] }`. The game is Hexa Fit.
 */
export class ProgressTestAPI {
  private progress?: PlayerProgress;
  private other?: PlayerProgress;
  private result?: PlayerProgress;
  private record?: LevelRecordProps | null;
  private error?: unknown;

  givenAProgressOf(data: ProgressData): this {
    this.progress = ProgressMother.of(GAME, data);
    return this;
  }

  givenItWasAlreadyMergedWith(data: ProgressData): this {
    this.progress = this.progress?.merge(ProgressMother.of(GAME, data));
    return this;
  }

  whenAProgressIsCreatedWith(data: ProgressData): this {
    try {
      this.result = ProgressMother.of(GAME, data);
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  whenAnEmptyProgressIsCreated(): this {
    this.result = ProgressMother.empty(GAME);
    return this;
  }

  whenItIsMergedWith(data: ProgressData): this {
    this.other = ProgressMother.of(GAME, data);
    this.result = this.progress?.merge(this.other);
    return this;
  }

  whenItIsMergedWithAnEmptyProgress(): this {
    this.result = this.progress?.merge(ProgressMother.empty(GAME));
    return this;
  }

  whenAnEmptyProgressIsMergedWithIt(): this {
    this.result = this.progress && ProgressMother.empty(GAME).merge(this.progress);
    return this;
  }

  whenItIsMergedWithTheProgressOfAnotherGame(): this {
    try {
      this.result = this.progress?.merge(ProgressMother.empty(ANOTHER_GAME));
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  whenTheRecordOfLevelIsAsked(level: number): this {
    const record = this.progress?.recordFor(level);
    this.record = record && {
      number: record.number,
      stars: record.stars,
      bestScore: record.bestScore,
      completed: record.completed,
    };
    return this;
  }

  thenTheProgressIs(data: ProgressData): this {
    expect(this.result && progressView(this.result)).toEqual({ gameId: GAME, ...data });
    return this;
  }

  /** Merging the other way round, the second progress with the first, gives the same progress. */
  thenTheResultIsTheSameTheOtherWayRound(): this {
    const swapped = this.progress && this.other?.merge(this.progress);
    expect(this.result && progressView(this.result)).toEqual(swapped && progressView(swapped));
    return this;
  }

  thenTheProgressIsRefused(): this {
    expect(this.error).toBeInstanceOf(InvalidProgressError);
    return this;
  }

  thenTheMergeIsRefused(): this {
    expect(this.error).toBeInstanceOf(ProgressMismatchError);
    return this;
  }

  thenTheRecordIs(record: LevelRecordProps): this {
    expect(this.record).toEqual(record);
    return this;
  }

  thenThereIsNoRecord(): this {
    expect(this.record).toBeNull();
    return this;
  }
}

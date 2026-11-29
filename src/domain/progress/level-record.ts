import { InvalidProgressError } from './progress-errors';

// Copied from the game client (UCAB-hexablock-game, src/domain/progress/level-record.ts): the merge
// rule must be identical on both sides, or a sync could undo what the other side keeps.

export type Stars = 0 | 1 | 2 | 3;

export interface LevelRecordProps {
  readonly number: number;
  readonly stars: number;
  readonly bestScore: number;
  readonly completed: boolean;
}

/** Best result of a player on one level. Immutable: merge returns a new record. */
export class LevelRecord {
  private constructor(
    readonly number: number,
    readonly stars: Stars,
    readonly bestScore: number,
    readonly completed: boolean,
  ) {}

  static create(props: LevelRecordProps): LevelRecord {
    if (!Number.isInteger(props.number) || props.number < 1) {
      throw new InvalidProgressError(`Level number must be an integer >= 1, got ${props.number}`);
    }
    if (!isStars(props.stars)) {
      throw new InvalidProgressError(`Stars must be an integer from 0 to 3, got ${props.stars}`);
    }
    if (!Number.isInteger(props.bestScore) || props.bestScore < 0) {
      throw new InvalidProgressError(`Best score must be an integer >= 0, got ${props.bestScore}`);
    }
    return new LevelRecord(props.number, props.stars, props.bestScore, props.completed);
  }

  /** Same rule as the client: highest stars, highest best score, completed on either side. */
  merge(other: LevelRecord): LevelRecord {
    return LevelRecord.create({
      number: this.number,
      stars: Math.max(this.stars, other.stars),
      bestScore: Math.max(this.bestScore, other.bestScore),
      completed: this.completed || other.completed,
    });
  }
}

function isStars(value: number): value is Stars {
  return Number.isInteger(value) && value >= 0 && value <= 3;
}

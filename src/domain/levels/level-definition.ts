import { GameId } from '../progress/game-id';
import { Difficulty, DIFFICULTIES, isDifficulty } from './difficulty';
import { InvalidLevelError } from './level-errors';
import { toLevelNumber } from './level-number';

/**
 * The section of a level specific to its `gameId` (API-05): any JSON object. The API stores it as it
 * is and never reads it; the game's level Builder does.
 */
export type LevelData = Readonly<Record<string, unknown>>;

export interface LevelDefinitionProps {
  readonly gameId: GameId;
  readonly number: number;
  readonly difficulty: string;
  readonly data: unknown;
}

/**
 * One level of a level-based game: the common part of every variant (same fields as the game's
 * LevelDefinition) plus `data`. The id is derived from the game and the number, so a level cannot
 * change identity and two levels of one game cannot share a number.
 */
export class LevelDefinition {
  private constructor(
    readonly id: string,
    readonly gameId: GameId,
    readonly number: number,
    readonly difficulty: Difficulty,
    readonly data: LevelData,
  ) {}

  static create(props: LevelDefinitionProps): LevelDefinition {
    const number = toLevelNumber(props.number);
    if (!isDifficulty(props.difficulty)) {
      throw new InvalidLevelError(
        `Difficulty must be one of ${DIFFICULTIES.join(', ')}, got "${props.difficulty}"`,
      );
    }
    if (!isJsonObject(props.data)) {
      throw new InvalidLevelError('Level data must be a JSON object');
    }
    // A copy, so the caller cannot change the level after it was validated.
    const data = structuredClone(props.data);
    return new LevelDefinition(
      `${props.gameId}-${number}`,
      props.gameId,
      number,
      props.difficulty,
      data,
    );
  }
}

function isJsonObject(value: unknown): value is LevelData {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

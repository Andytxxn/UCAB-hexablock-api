import { LevelDefinition } from '../../../src/domain/levels/level-definition';
import { InvalidLevelError } from '../../../src/domain/levels/level-errors';
import { toGameId } from '../../../src/domain/progress/game-id';
import { levelView } from '../views';

/** A level as an admin sends it. Whatever a test leaves out is valid. */
export interface LevelToDefine {
  readonly game?: string;
  readonly number?: number;
  readonly difficulty?: string;
  readonly data?: unknown;
}

/**
 * Testing API of a level definition: the common part of the levels of every game (number, difficulty)
 * and the section of its game, which the API keeps as it is.
 */
export class LevelDefinitionTestAPI {
  private level?: LevelDefinition;
  private sent?: Record<string, unknown>;
  private error?: unknown;

  whenALevelIsDefinedWith(level: LevelToDefine): this {
    try {
      this.level = LevelDefinition.create({
        gameId: toGameId(level.game ?? 'hexa-fit'),
        number: level.number ?? 1,
        difficulty: level.difficulty ?? 'easy',
        data: level.data === undefined ? { goals: 3 } : level.data,
      });
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  /** The level is defined with `{ goals: 3 }`, and then the caller changes the object it had sent. */
  whenTheCallerChangesTheDataItSentAfterDefiningTheLevel(): this {
    this.sent = { goals: 3 };
    this.whenALevelIsDefinedWith({ data: this.sent });
    this.sent.goals = 99;
    return this;
  }

  thenTheLevelIs(level: {
    id: string;
    gameId: string;
    number: number;
    difficulty: string;
    data: unknown;
  }): this {
    expect(this.level && levelView(this.level)).toEqual(level);
    return this;
  }

  thenTheLevelIsAccepted(): this {
    expect(this.error).toBeUndefined();
    return this;
  }

  thenTheLevelIsRefused(): this {
    expect(this.error).toBeInstanceOf(InvalidLevelError);
    return this;
  }

  thenTheDataOfTheLevelIs(data: unknown): this {
    expect(this.level?.data).toEqual(data);
    return this;
  }
}

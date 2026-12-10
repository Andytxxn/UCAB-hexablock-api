import { LevelDefinition } from '../../../src/domain/levels/level-definition';
import { toGameId } from '../../../src/domain/progress/game-id';

interface LevelOverrides {
  gameId?: string;
  number?: number;
  difficulty?: string;
  data?: unknown;
}

/** Object Mother: level definitions, built with `LevelDefinition.create` so their rules hold. */
export class LevelMother {
  /** Level 1 of Hexa Fit, easy, with `{ goals: 3 }` as its game section. */
  static of(overrides: LevelOverrides = {}): LevelDefinition {
    return LevelDefinition.create({
      gameId: toGameId(overrides.gameId ?? 'hexa-fit'),
      number: overrides.number ?? 1,
      difficulty: overrides.difficulty ?? 'easy',
      data: overrides.data ?? { goals: 3 },
    });
  }
}

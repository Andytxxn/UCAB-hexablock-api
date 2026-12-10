import { LevelDefinition } from '../../../src/domain/levels/level-definition';
import { toGameId } from '../../../src/domain/progress/game-id';

interface LevelFixture {
  gameId?: string;
  number?: number;
  difficulty?: string;
  data?: unknown;
}

export function buildLevel(overrides: LevelFixture = {}): LevelDefinition {
  return LevelDefinition.create({
    gameId: toGameId(overrides.gameId ?? 'hexa-fit'),
    number: overrides.number ?? 1,
    difficulty: overrides.difficulty ?? 'easy',
    data: overrides.data ?? { goals: 3 },
  });
}

/** Public values of a level, so results can be compared with toEqual. */
export const levelView = (level: LevelDefinition) => ({
  id: level.id,
  gameId: level.gameId,
  number: level.number,
  difficulty: level.difficulty,
  data: level.data,
});

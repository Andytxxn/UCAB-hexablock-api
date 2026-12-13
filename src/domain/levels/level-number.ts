import { InvalidLevelError } from './level-errors';

/**
 * Position of a level in its game, from 1. Same rule as the game client (UCAB-hexablock-game,
 * src/domain/levels/level-number.ts).
 */
export function toLevelNumber(value: number): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new InvalidLevelError(`Level number must be an integer >= 1, got ${value}`);
  }
  return value;
}

import { GameConfig } from '../infrastructure/games/configured-game-catalog';

/**
 * The game variants this API serves. Adding a fifth variant is one more entry here: no use case,
 * endpoint or table changes (API-08). `hasLevels` decides which leaderboards the game has: endless
 * games rank by high score, level-based games by level and by the sum of their levels.
 */
export const REGISTERED_GAMES: readonly GameConfig[] = [
  { id: 'hexa-lines', hasLevels: false },
  { id: 'hexa-fit', hasLevels: true },
  { id: 'hexa-sort', hasLevels: true },
  { id: 'hexa-merge', hasLevels: false },
];

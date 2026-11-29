import { ISaveLevelUseCase, SaveLevelInput } from '../../application/ports/in/levels.port';
import { LevelSaveOutcome } from '../../application/ports/out/level-repository.port';

/**
 * Example levels for local development, so the client has something to load. The shape of `data`
 * is illustrative, taken from SPEC §2; the game's level Builder decides the real one. Cells use
 * axial coordinates (q, r).
 *
 * - Hexa Fit: a closed figure and pieces whose total area equals the area of the figure.
 * - Hexa Sort: a board of radius 2 (19 cells) and the number of goals to reach.
 */
export const DEVELOPMENT_LEVELS: readonly SaveLevelInput[] = [
  {
    gameId: 'hexa-fit',
    number: 1,
    difficulty: 'easy',
    data: {
      figure: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 0, r: 1 },
      ],
      pieces: [
        {
          cells: [
            { q: 0, r: 0 },
            { q: 1, r: 0 },
          ],
        },
        { cells: [{ q: 0, r: 0 }] },
      ],
    },
  },
  {
    gameId: 'hexa-fit',
    number: 2,
    difficulty: 'medium',
    data: {
      figure: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 2, r: 0 },
        { q: 1, r: -1 },
      ],
      pieces: [
        {
          cells: [
            { q: 0, r: 0 },
            { q: 1, r: 0 },
          ],
        },
        {
          cells: [
            { q: 0, r: 0 },
            { q: 0, r: -1 },
          ],
        },
      ],
    },
  },
  {
    gameId: 'hexa-fit',
    number: 3,
    difficulty: 'hard',
    data: {
      // A hexagon of radius 1: the centre and its six neighbours.
      figure: [
        { q: 0, r: 0 },
        { q: 1, r: 0 },
        { q: 1, r: -1 },
        { q: 0, r: -1 },
        { q: -1, r: 0 },
        { q: -1, r: 1 },
        { q: 0, r: 1 },
      ],
      pieces: [
        {
          cells: [
            { q: 0, r: 0 },
            { q: 1, r: 0 },
            { q: 2, r: 0 },
          ],
        },
        {
          cells: [
            { q: 0, r: 0 },
            { q: 0, r: 1 },
            { q: 0, r: 2 },
          ],
        },
        { cells: [{ q: 0, r: 0 }] },
      ],
    },
  },
  { gameId: 'hexa-sort', number: 1, difficulty: 'easy', data: { boardRadius: 2, goals: 2 } },
  { gameId: 'hexa-sort', number: 2, difficulty: 'medium', data: { boardRadius: 2, goals: 3 } },
  { gameId: 'hexa-sort', number: 3, difficulty: 'hard', data: { boardRadius: 2, goals: 5 } },
];

/** Saves each level through the save use case, so the seed obeys the same rules as the API. */
export async function seedLevels(
  saveLevel: ISaveLevelUseCase,
  levels: readonly SaveLevelInput[],
): Promise<LevelSaveOutcome[]> {
  const outcomes: LevelSaveOutcome[] = [];
  for (const level of levels) {
    outcomes.push((await saveLevel.execute(level)).outcome);
  }
  return outcomes;
}

/** The seed replaces levels with the same number, so it must never touch a production database. */
export function assertNotProduction(env: Record<string, string | undefined>): void {
  if (env.NODE_ENV === 'production') {
    throw new Error('The level seed is for development only (NODE_ENV is production)');
  }
}

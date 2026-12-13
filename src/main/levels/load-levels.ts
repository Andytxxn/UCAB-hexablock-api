import { join } from 'node:path';
import {
  IGetLevelUseCase,
  ISaveLevelUseCase,
  SaveLevelInput,
} from '../../application/ports/in/levels.port';
import { LevelNotFoundError } from '../../domain/levels/level-errors';

/** What loading did with one level: stored a new one, replaced an existing one or left it alone. */
export type LevelLoadOutcome = 'created' | 'replaced' | 'skipped';

export interface LoadLevelsOptions {
  /** Replace levels that already exist. Without it, a level an admin edited is never touched. */
  readonly overwrite: boolean;
}

export interface LoadLevelsUseCases {
  readonly getLevel: IGetLevelUseCase;
  readonly saveLevel: ISaveLevelUseCase;
}

// Same relative path from src/ (ts-jest) and from dist/ (nest build): both sit one level below the root.
export const OFFICIAL_LEVELS_FOLDER = join(__dirname, '..', '..', '..', 'levels');

/**
 * Stores the given levels through the level use cases, so loading obeys the same rules as the API.
 * Idempotent: by default it only creates the levels that are missing; with `overwrite` it also
 * replaces existing ones with the same game and number. Levels that are not given are never touched.
 */
export async function loadLevels(
  useCases: LoadLevelsUseCases,
  levels: readonly SaveLevelInput[],
  options: LoadLevelsOptions,
): Promise<LevelLoadOutcome[]> {
  const outcomes: LevelLoadOutcome[] = [];
  for (const level of levels) {
    if (!options.overwrite && (await exists(useCases.getLevel, level))) {
      outcomes.push('skipped');
      continue;
    }
    outcomes.push((await useCases.saveLevel.execute(level)).outcome);
  }
  return outcomes;
}

async function exists(getLevel: IGetLevelUseCase, level: SaveLevelInput): Promise<boolean> {
  try {
    await getLevel.execute({ gameId: level.gameId, number: level.number });
    return true;
  } catch (error) {
    if (error instanceof LevelNotFoundError) return false;
    throw error;
  }
}

/** Command-line arguments of `npm run db:levels`: only `--overwrite`. */
export function parseLoadLevelsArgs(args: readonly string[]): LoadLevelsOptions {
  const unknown = args.find((arg) => arg !== '--overwrite');
  if (unknown !== undefined) {
    throw new Error(`Unknown argument "${unknown}". Usage: db:levels [--overwrite]`);
  }
  return { overwrite: args.includes('--overwrite') };
}

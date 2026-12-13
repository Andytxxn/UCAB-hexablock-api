import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { SaveLevelInput } from '../../application/ports/in/levels.port';

/**
 * Reads level files laid out as `<folder>/<gameId>/<number>.json`, the format of the game client's
 * `assets/levels/`. Each file holds `id`, `number`, `difficulty` and the fields of its game: those
 * fields become the level's `data` (API-05). The file's `id` is dropped, because the API derives it
 * from the game and the number. Checking the values is left to the save use case.
 *
 * Returns the levels sorted by game and number, so loading them is reproducible.
 */
export async function readLevelFiles(folder: string): Promise<SaveLevelInput[]> {
  const entries = await readdir(folder, { withFileTypes: true });
  const gameIds = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  const levels: SaveLevelInput[] = [];
  for (const gameId of gameIds) {
    const files = (await readdir(join(folder, gameId))).filter((name) => name.endsWith('.json'));
    const gameLevels = await Promise.all(
      files.map((name) => readLevelFile(gameId, join(folder, gameId, name))),
    );
    levels.push(...gameLevels.sort((a, b) => a.number - b.number));
  }
  return levels;
}

async function readLevelFile(gameId: string, path: string): Promise<SaveLevelInput> {
  const fail = (reason: string) => new Error(`Invalid level file ${path}: ${reason}`);

  let content: unknown;
  try {
    content = JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    throw fail(error instanceof Error ? error.message : String(error));
  }
  if (typeof content !== 'object' || content === null || Array.isArray(content)) {
    throw fail('it must hold a JSON object');
  }

  const { id: _id, number, difficulty, ...data } = content as Record<string, unknown>;
  const fileNumber = Number(basename(path, '.json'));
  if (number !== fileNumber) {
    throw fail(`it holds number ${String(number)}, but its name says ${fileNumber}`);
  }
  return { gameId, number: fileNumber, difficulty: String(difficulty), data };
}

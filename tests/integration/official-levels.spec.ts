import { SaveLevelInput } from '../../src/application/ports/in/levels.port';
import { GetLevelUseCase } from '../../src/application/use-cases/get-level.use-case';
import { GetLevelsUseCase } from '../../src/application/use-cases/get-levels.use-case';
import { SaveLevelUseCase } from '../../src/application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';
import { readLevelFiles } from '../../src/infrastructure/levels/level-files';
import { DrizzleLevelRepository } from '../../src/infrastructure/persistence/drizzle-level.repository';
import { REGISTERED_GAMES } from '../../src/main/games';
import { loadLevels, OFFICIAL_LEVELS_FOLDER } from '../../src/main/levels/load-levels';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

// Each test boots an in-memory PGlite and stores the 25 levels one by one. That takes ~1 s alone, but
// went over Jest's 5 s default while every worker of the full suite boots its own PGlite.
jest.setTimeout(30_000);

const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

const OFFICIAL_IDS = [
  ...range(15).map((number) => `hexa-fit-${number}`),
  ...range(10).map((number) => `hexa-sort-${number}`),
];

describe('official level files', () => {
  let levels: SaveLevelInput[];

  beforeAll(async () => {
    levels = await readLevelFiles(OFFICIAL_LEVELS_FOLDER);
  });

  it('should_hold_15_hexa_fit_and_10_hexa_sort_levels_when_read', () => {
    // Arrange
    const ids = () => levels.map((level) => `${level.gameId}-${level.number}`);

    // Act
    const read = ids();

    // Assert
    expect(read).toEqual(OFFICIAL_IDS);
  });

  // SPEC §2: the pieces of a Hexa Fit level cover exactly the area of its figure.
  it('should_have_pieces_whose_total_area_equals_the_figure_when_hexa_fit', () => {
    // Arrange
    type Cell = [number, number];
    const fit = levels
      .filter((level) => level.gameId === 'hexa-fit')
      .map((level) => level.data as { figure: Cell[]; pieces: { cells: Cell[] }[] });

    // Act
    const areas = fit.map((data) => ({
      figure: new Set(data.figure.map((cell) => cell.join(','))).size,
      pieces: data.pieces.reduce((total, piece) => total + piece.cells.length, 0),
    }));

    // Assert
    for (const area of areas) expect(area.pieces).toBe(area.figure);
  });
});

describe('loading the official levels', () => {
  let database: TestDatabase;
  let getLevels: GetLevelsUseCase;
  let useCases: { getLevel: GetLevelUseCase; saveLevel: SaveLevelUseCase };
  let levels: SaveLevelInput[];

  beforeEach(async () => {
    database = await createTestDatabase();
    const games = new ConfiguredGameCatalog(REGISTERED_GAMES);
    const repository = new DrizzleLevelRepository(database.db);
    getLevels = new GetLevelsUseCase(games, repository);
    useCases = {
      getLevel: new GetLevelUseCase(games, repository),
      saveLevel: new SaveLevelUseCase(games, repository),
    };
    levels = await readLevelFiles(OFFICIAL_LEVELS_FOLDER);
  });

  afterEach(async () => {
    await database.close();
  });

  const storedIds = async () => {
    const fit = await getLevels.execute({ gameId: 'hexa-fit' });
    const sort = await getLevels.execute({ gameId: 'hexa-sort' });
    return [...fit, ...sort].map((level) => level.id);
  };

  it('should_store_the_25_official_levels_when_the_database_is_empty', async () => {
    // Arrange
    const options = { overwrite: false };

    // Act
    const outcomes = await loadLevels(useCases, levels, options);

    // Assert
    expect(outcomes.filter((outcome) => outcome === 'created')).toHaveLength(25);
    expect(await storedIds()).toEqual(OFFICIAL_IDS);
  });

  it('should_skip_all_of_them_and_keep_25_levels_when_it_runs_twice', async () => {
    // Arrange
    await loadLevels(useCases, levels, { overwrite: false });

    // Act
    const outcomes = await loadLevels(useCases, levels, { overwrite: false });

    // Assert
    expect(outcomes.every((outcome) => outcome === 'skipped')).toBe(true);
    expect(await storedIds()).toEqual(OFFICIAL_IDS);
  });

  it('should_keep_a_level_that_is_not_official_when_loading', async () => {
    // Arrange
    await useCases.saveLevel.execute({
      gameId: 'hexa-sort',
      number: 11,
      difficulty: 'hard',
      data: { goals: 9, colors: ['color1'] },
    });

    // Act
    await loadLevels(useCases, levels, { overwrite: true });

    // Assert
    expect(await storedIds()).toEqual([...OFFICIAL_IDS, 'hexa-sort-11']);
  });
});

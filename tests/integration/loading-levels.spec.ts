import { SaveLevelInput } from '../../src/application/ports/in/levels.port';
import { GetLevelUseCase } from '../../src/application/use-cases/get-level.use-case';
import { GetLevelsUseCase } from '../../src/application/use-cases/get-levels.use-case';
import { SaveLevelUseCase } from '../../src/application/use-cases/save-level.use-case';
import { ConfiguredGameCatalog } from '../../src/infrastructure/games/configured-game-catalog';
import { InMemoryLevelRepository } from '../support/doubles/in-memory-level.repository';
import { REGISTERED_GAMES } from '../../src/main/games';
import { loadLevels, parseLoadLevelsArgs } from '../../src/main/levels/load-levels';

describe('Loading levels into the API', () => {
  let getLevels: GetLevelsUseCase;
  let useCases: { getLevel: GetLevelUseCase; saveLevel: SaveLevelUseCase };

  beforeEach(() => {
    const games = new ConfiguredGameCatalog(REGISTERED_GAMES);
    const repository = new InMemoryLevelRepository();
    getLevels = new GetLevelsUseCase(games, repository);
    useCases = {
      getLevel: new GetLevelUseCase(games, repository),
      saveLevel: new SaveLevelUseCase(games, repository),
    };
  });

  const sortLevel = (number: number, goals: number): SaveLevelInput => ({
    gameId: 'hexa-sort',
    number,
    difficulty: 'easy',
    data: { goals },
  });

  const storedGoals = async () =>
    (await getLevels.execute({ gameId: 'hexa-sort' })).map(
      (level) => `${level.number}:${String(level.data.goals)}`,
    );

  it('should_create_every_level_when_none_of_them_exists', async () => {
    // Arrange
    const levels = [sortLevel(1, 2), sortLevel(2, 3)];

    // Act
    const outcomes = await loadLevels(useCases, levels, { overwrite: false });

    // Assert
    expect(outcomes).toEqual(['created', 'created']);
    expect(await storedGoals()).toEqual(['1:2', '2:3']);
  });

  it('should_skip_and_keep_an_existing_level_when_not_overwriting', async () => {
    // Arrange
    await useCases.saveLevel.execute(sortLevel(1, 9));

    // Act
    const outcomes = await loadLevels(useCases, [sortLevel(1, 2), sortLevel(2, 3)], {
      overwrite: false,
    });

    // Assert
    expect(outcomes).toEqual(['skipped', 'created']);
    expect(await storedGoals()).toEqual(['1:9', '2:3']);
  });

  it('should_replace_an_existing_level_with_the_loaded_one_when_overwriting', async () => {
    // Arrange
    await useCases.saveLevel.execute(sortLevel(1, 9));

    // Act
    const outcomes = await loadLevels(useCases, [sortLevel(1, 2)], { overwrite: true });

    // Assert
    expect(outcomes).toEqual(['replaced']);
    expect(await storedGoals()).toEqual(['1:2']);
  });

  it.each([false, true])(
    'should_keep_levels_that_are_not_loaded_when_overwrite_is_%s',
    async (overwrite) => {
      // Arrange
      await useCases.saveLevel.execute(sortLevel(7, 4));

      // Act
      await loadLevels(useCases, [sortLevel(1, 2)], { overwrite });

      // Assert
      expect(await storedGoals()).toEqual(['1:2', '7:4']);
    },
  );
});

describe('Loading levels: the arguments of the command', () => {
  it('should_not_overwrite_when_no_flag_is_given', () => {
    // Arrange
    const args: string[] = [];

    // Act
    const options = parseLoadLevelsArgs(args);

    // Assert
    expect(options).toEqual({ overwrite: false });
  });

  it('should_overwrite_when_the_overwrite_flag_is_given', () => {
    // Arrange
    const args = ['--overwrite'];

    // Act
    const options = parseLoadLevelsArgs(args);

    // Assert
    expect(options).toEqual({ overwrite: true });
  });

  it('should_fail_when_an_unknown_argument_is_given', () => {
    // Arrange
    const args = ['--force'];

    // Act
    const parse = () => parseLoadLevelsArgs(args);

    // Assert
    expect(parse).toThrow('Unknown argument "--force"');
  });
});

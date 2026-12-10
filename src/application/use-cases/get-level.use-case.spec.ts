import { InvalidLevelError, LevelNotFoundError } from '../../domain/levels/level-errors';
import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { FakeGameCatalog } from '../../../tests/support/doubles/fake-game-catalog';
import { InMemoryLevelRepository } from '../../../tests/support/doubles/in-memory-level.repository';
import { buildLevel, levelView } from '../../../tests/support/doubles/level.fixture';
import { GetLevelUseCase } from './get-level.use-case';

describe('GetLevelUseCase', () => {
  let levels: InMemoryLevelRepository;
  let useCase: GetLevelUseCase;

  beforeEach(() => {
    levels = new InMemoryLevelRepository();
    useCase = new GetLevelUseCase(new FakeGameCatalog(['hexa-lines', 'hexa-fit']), levels);
  });

  it('should_return_the_level_when_the_game_has_a_level_with_that_number', async () => {
    // Arrange
    await levels.save(buildLevel({ number: 2, difficulty: 'hard', data: { goals: 5 } }));

    // Act
    const result = await useCase.execute({ gameId: 'hexa-fit', number: 2 });

    // Assert
    expect(levelView(result)).toEqual({
      id: 'hexa-fit-2',
      gameId: 'hexa-fit',
      number: 2,
      difficulty: 'hard',
      data: { goals: 5 },
    });
  });

  it('should_throw_level_not_found_when_the_game_has_no_level_with_that_number', async () => {
    // Arrange
    await levels.save(buildLevel({ number: 1 }));

    // Act
    const execution = useCase.execute({ gameId: 'hexa-fit', number: 2 });

    // Assert
    await expect(execution).rejects.toThrow(LevelNotFoundError);
  });

  it('should_throw_invalid_level_when_number_is_below_1', async () => {
    // Arrange
    const request = { gameId: 'hexa-fit', number: 0 };

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(InvalidLevelError);
  });

  it.each([
    ['game is endless', 'hexa-lines'],
    ['game is not registered', 'hexa-sort'],
  ])('should_throw_game_not_found_when_%s', async (_condition, gameId) => {
    // Arrange
    const request = { gameId, number: 1 };

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(GameNotFoundError);
  });
});

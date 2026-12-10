import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { FakeGameCatalog } from '../../../tests/support/doubles/fake-game-catalog';
import { InMemoryLevelRepository } from '../../../tests/support/doubles/in-memory-level.repository';
import { buildLevel } from '../../../tests/support/doubles/level.fixture';
import { GetLevelsUseCase } from './get-levels.use-case';

describe('GetLevelsUseCase', () => {
  let levels: InMemoryLevelRepository;
  let useCase: GetLevelsUseCase;

  beforeEach(() => {
    levels = new InMemoryLevelRepository();
    const games = new FakeGameCatalog(['hexa-lines', 'hexa-fit', 'hexa-sort']);
    useCase = new GetLevelsUseCase(games, levels);
  });

  it('should_return_only_the_levels_of_the_requested_game_when_several_games_have_levels', async () => {
    // Arrange
    await levels.save(buildLevel({ gameId: 'hexa-fit', number: 1 }));
    await levels.save(buildLevel({ gameId: 'hexa-sort', number: 1 }));
    await levels.save(buildLevel({ gameId: 'hexa-fit', number: 2 }));

    // Act
    const result = await useCase.execute({ gameId: 'hexa-fit' });

    // Assert
    expect(result.map((level) => level.id)).toEqual(['hexa-fit-1', 'hexa-fit-2']);
  });

  it('should_return_an_empty_list_when_the_game_has_no_levels_yet', async () => {
    // Arrange
    const request = { gameId: 'hexa-sort' };

    // Act
    const result = await useCase.execute(request);

    // Assert
    expect(result).toEqual([]);
  });

  it.each([
    ['game is endless', 'hexa-lines'],
    ['game is not registered', 'hexa-merge'],
    ['game id is not kebab case', 'Hexa_Fit'],
  ])('should_throw_game_not_found_when_%s', async (_condition, gameId) => {
    // Arrange
    const request = { gameId };

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(GameNotFoundError);
  });
});

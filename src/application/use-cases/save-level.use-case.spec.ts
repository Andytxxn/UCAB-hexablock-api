import { InvalidLevelError } from '../../domain/levels/level-errors';
import { toGameId } from '../../domain/progress/game-id';
import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { FakeGameCatalog } from '../../../tests/support/doubles/fake-game-catalog';
import { InMemoryLevelRepository } from '../../../tests/support/doubles/in-memory-level.repository';
import { levelView } from '../../../tests/support/doubles/level.fixture';
import { SaveLevelInput } from '../ports/in/levels.port';
import { SaveLevelUseCase } from './save-level.use-case';

const FIT = toGameId('hexa-fit');

const input = (overrides: Partial<SaveLevelInput> = {}): SaveLevelInput => ({
  gameId: 'hexa-fit',
  number: 4,
  difficulty: 'medium',
  data: { figure: [{ q: 0, r: 0 }] },
  ...overrides,
});

describe('SaveLevelUseCase', () => {
  let levels: InMemoryLevelRepository;
  let useCase: SaveLevelUseCase;

  beforeEach(() => {
    levels = new InMemoryLevelRepository();
    useCase = new SaveLevelUseCase(new FakeGameCatalog(['hexa-lines', 'hexa-fit']), levels);
  });

  it('should_create_and_return_the_level_when_the_number_is_new', async () => {
    // Arrange
    const request = input();

    // Act
    const result = await useCase.execute(request);

    // Assert
    expect(result.outcome).toBe('created');
    expect(levelView(result.level)).toEqual({
      id: 'hexa-fit-4',
      gameId: 'hexa-fit',
      number: 4,
      difficulty: 'medium',
      data: { figure: [{ q: 0, r: 0 }] },
    });
  });

  it('should_persist_the_level_when_it_is_saved', async () => {
    // Arrange
    const request = input();

    // Act
    await useCase.execute(request);

    // Assert
    const stored = await levels.findByNumber(FIT, 4);
    expect(stored && levelView(stored)).toMatchObject({ id: 'hexa-fit-4', difficulty: 'medium' });
  });

  it('should_replace_the_stored_level_when_the_number_already_exists', async () => {
    // Arrange
    await useCase.execute(input({ difficulty: 'easy', data: { goals: 1 } }));

    // Act
    const result = await useCase.execute(input({ difficulty: 'hard', data: { goals: 9 } }));

    // Assert
    expect(result.outcome).toBe('replaced');
    const stored = await levels.findAll(FIT);
    expect(stored.map(levelView)).toEqual([
      { id: 'hexa-fit-4', gameId: 'hexa-fit', number: 4, difficulty: 'hard', data: { goals: 9 } },
    ]);
  });

  it('should_throw_invalid_level_and_store_nothing_when_the_level_is_invalid', async () => {
    // Arrange
    const request = input({ difficulty: 'extreme' });

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(InvalidLevelError);
    expect(await levels.findAll(FIT)).toEqual([]);
  });

  it.each([
    ['game is endless', 'hexa-lines'],
    ['game is not registered', 'hexa-sort'],
  ])('should_throw_game_not_found_when_%s', async (_condition, gameId) => {
    // Arrange
    const request = input({ gameId });

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(GameNotFoundError);
  });
});

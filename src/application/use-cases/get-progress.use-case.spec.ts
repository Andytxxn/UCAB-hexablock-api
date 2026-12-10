import { toGameId } from '../../domain/progress/game-id';
import { LevelRecord } from '../../domain/progress/level-record';
import { PlayerProgress } from '../../domain/progress/player-progress';
import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { FakeGameCatalog } from '../../../tests/support/doubles/fake-game-catalog';
import { InMemoryProgressRepository } from '../../../tests/support/doubles/in-memory-progress.repository';
import { progressView } from '../../../tests/support/doubles/progress.fixture';
import { Actor } from '../ports/in/actor';
import { GetProgressUseCase } from './get-progress.use-case';

const ANA: Actor = { userId: 'user-ana', role: 'player' };
const BRUNO: Actor = { userId: 'user-bruno', role: 'player' };
const FIT = toGameId('hexa-fit');

describe('GetProgressUseCase', () => {
  let progress: InMemoryProgressRepository;
  let useCase: GetProgressUseCase;

  beforeEach(() => {
    progress = new InMemoryProgressRepository();
    useCase = new GetProgressUseCase(new FakeGameCatalog(['hexa-lines', 'hexa-fit']), progress);
  });

  const storeFor = (actor: Actor, highScore: number) =>
    progress.update(actor.userId, FIT, () =>
      PlayerProgress.create({
        gameId: FIT,
        highScore,
        records: [LevelRecord.create({ number: 1, stars: 3, bestScore: 900, completed: true })],
      }),
    );

  it('should_return_empty_progress_when_actor_has_never_synced_the_game', async () => {
    // Arrange
    const request = { actor: ANA, input: { gameId: 'hexa-fit' } };

    // Act
    const result = await useCase.execute(request);

    // Assert
    expect(progressView(result)).toEqual({ gameId: 'hexa-fit', highScore: 0, records: [] });
  });

  it('should_return_stored_progress_of_the_actor_when_it_exists', async () => {
    // Arrange
    await storeFor(ANA, 1200);

    // Act
    const result = await useCase.execute({ actor: ANA, input: { gameId: 'hexa-fit' } });

    // Assert
    expect(progressView(result)).toEqual({
      gameId: 'hexa-fit',
      highScore: 1200,
      records: [{ number: 1, stars: 3, bestScore: 900, completed: true }],
    });
  });

  it('should_not_return_progress_of_another_user_when_actor_has_none', async () => {
    // Arrange
    await storeFor(ANA, 1200);

    // Act
    const result = await useCase.execute({ actor: BRUNO, input: { gameId: 'hexa-fit' } });

    // Assert
    expect(result.highScore).toBe(0);
  });

  it.each([
    ['game is not registered', 'hexa-merge'],
    ['game id is not kebab case', 'Hexa_Fit'],
  ])('should_throw_game_not_found_when_%s', async (_condition, gameId) => {
    // Arrange
    const request = { actor: ANA, input: { gameId } };

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(GameNotFoundError);
  });
});

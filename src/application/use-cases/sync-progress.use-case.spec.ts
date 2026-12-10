import { toGameId } from '../../domain/progress/game-id';
import { LevelRecord } from '../../domain/progress/level-record';
import { PlayerProgress } from '../../domain/progress/player-progress';
import { GameNotFoundError, InvalidProgressError } from '../../domain/progress/progress-errors';
import { FakeGameCatalog } from '../../../tests/support/doubles/fake-game-catalog';
import { InMemoryProgressRepository } from '../../../tests/support/doubles/in-memory-progress.repository';
import { progressView } from '../../../tests/support/doubles/progress.fixture';
import { Actor } from '../ports/in/actor';
import { IncomingProgress } from '../ports/in/progress.port';
import { SyncProgressUseCase } from './sync-progress.use-case';

const ANA: Actor = { userId: 'user-ana', role: 'player' };
const FIT = toGameId('hexa-fit');

const device: IncomingProgress = {
  highScore: 800,
  records: [
    { number: 1, stars: 1, bestScore: 900, completed: true },
    { number: 2, stars: 2, bestScore: 400, completed: false },
  ],
};

describe('SyncProgressUseCase', () => {
  let progress: InMemoryProgressRepository;
  let useCase: SyncProgressUseCase;

  beforeEach(() => {
    progress = new InMemoryProgressRepository();
    useCase = new SyncProgressUseCase(new FakeGameCatalog(['hexa-lines', 'hexa-fit']), progress);
  });

  const sync = (input: IncomingProgress, gameId = 'hexa-fit') =>
    useCase.execute({ actor: ANA, input: { gameId, progress: input } });

  it('should_store_and_return_device_progress_when_nothing_is_stored', async () => {
    // Arrange
    const incoming = device;

    // Act
    const result = await sync(incoming);

    // Assert
    const expected = { gameId: 'hexa-fit', ...device };
    expect({
      returned: progressView(result),
      stored: progressView(await progress.load(ANA.userId, FIT)),
    }).toEqual({ returned: expected, stored: expected });
  });

  it('should_store_and_return_the_merge_when_progress_is_already_stored', async () => {
    // Arrange
    await progress.update(ANA.userId, FIT, () =>
      PlayerProgress.create({
        gameId: FIT,
        highScore: 1200,
        records: [
          LevelRecord.create({ number: 1, stars: 3, bestScore: 500, completed: false }),
          LevelRecord.create({ number: 3, stars: 0, bestScore: 50, completed: false }),
        ],
      }),
    );

    // Act
    const result = await sync(device);

    // Assert
    const expected = {
      gameId: 'hexa-fit',
      highScore: 1200,
      records: [
        { number: 1, stars: 3, bestScore: 900, completed: true },
        { number: 2, stars: 2, bestScore: 400, completed: false },
        { number: 3, stars: 0, bestScore: 50, completed: false },
      ],
    };
    expect({
      returned: progressView(result),
      stored: progressView(await progress.load(ANA.userId, FIT)),
    }).toEqual({ returned: expected, stored: expected });
  });

  it('should_return_the_same_progress_when_the_same_sync_is_repeated', async () => {
    // Arrange
    const first = await sync(device);

    // Act
    const second = await sync(device);

    // Assert
    expect(progressView(second)).toEqual(progressView(first));
  });

  it('should_accept_progress_when_its_game_id_matches_the_requested_game', async () => {
    // Arrange
    const incoming = { ...device, gameId: 'hexa-fit' };

    // Act
    const result = await sync(incoming);

    // Assert
    expect(result.highScore).toBe(800);
  });

  it.each([
    ['game is not registered', 'hexa-merge'],
    ['game id is not kebab case', 'Hexa_Fit'],
  ])('should_throw_game_not_found_and_store_nothing_when_%s', async (_condition, gameId) => {
    // Arrange
    const incoming = device;

    // Act
    const execution = sync(incoming, gameId);

    // Assert
    await expect(execution).rejects.toThrow(GameNotFoundError);
    expect(progress.count()).toBe(0);
  });

  it.each([
    ['its game id names another game', { ...device, gameId: 'hexa-lines' }],
    ['high score is negative', { ...device, highScore: -1 }],
    [
      'stars are out of range',
      { highScore: 0, records: [{ number: 1, stars: 4, bestScore: 0, completed: false }] },
    ],
    [
      'a level is repeated',
      {
        highScore: 0,
        records: [
          { number: 1, stars: 1, bestScore: 0, completed: false },
          { number: 1, stars: 2, bestScore: 0, completed: false },
        ],
      },
    ],
  ])('should_throw_invalid_progress_and_store_nothing_when_%s', async (_condition, incoming) => {
    // Arrange
    const invalid = incoming;

    // Act
    const execution = sync(invalid);

    // Assert
    await expect(execution).rejects.toThrow(InvalidProgressError);
    expect(progress.count()).toBe(0);
  });
});

import { FakeGameCatalog } from '../../../tests/support/doubles/fake-game-catalog';
import { InMemoryLeaderboardQuery } from '../../../tests/support/doubles/in-memory-leaderboard.query';
import { InvalidLeaderboardQueryError } from '../../domain/leaderboard/leaderboard-errors';
import { toGameId } from '../../domain/progress/game-id';
import { LevelRecord } from '../../domain/progress/level-record';
import { PlayerProgress } from '../../domain/progress/player-progress';
import { GameNotFoundError } from '../../domain/progress/progress-errors';
import { ActorRequest } from '../ports/in/actor';
import { GetLeaderboardInput } from '../ports/in/leaderboard.port';
import { GetLeaderboardUseCase } from './get-leaderboard.use-case';

const actor = { userId: 'user-ana', role: 'player' } as const;

const request = (input: GetLeaderboardInput): ActorRequest<GetLeaderboardInput> => ({
  actor,
  input,
});

const endless = (highScore: number) =>
  PlayerProgress.create({ gameId: toGameId('hexa-lines'), highScore, records: [] });

/** Hexa Fit progress with one best score per level: levels(100, 0, 50) is levels 1 to 3. */
const levels = (...bestScores: number[]) =>
  PlayerProgress.create({
    gameId: toGameId('hexa-fit'),
    highScore: 0,
    records: bestScores.map((bestScore, i) =>
      LevelRecord.create({ number: i + 1, stars: 1, bestScore, completed: true }),
    ),
  });

describe('GetLeaderboardUseCase', () => {
  let query: InMemoryLeaderboardQuery;
  let useCase: GetLeaderboardUseCase;

  beforeEach(() => {
    query = new InMemoryLeaderboardQuery();
    useCase = new GetLeaderboardUseCase(new FakeGameCatalog(['hexa-lines', 'hexa-fit']), query);
  });

  it('should_rank_players_by_high_score_when_game_is_endless', async () => {
    // Arrange
    query.withProgress('ana', endless(300)).withProgress('bob', endless(900));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-lines' }));

    // Assert
    expect(entries).toEqual([
      { rank: 1, username: 'bob', score: 900 },
      { rank: 2, username: 'ana', score: 300 },
    ]);
  });

  it('should_rank_players_by_best_score_of_the_level_when_level_is_given', async () => {
    // Arrange
    query.withProgress('ana', levels(100, 700)).withProgress('bob', levels(900, 200));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-fit', level: 2 }));

    // Assert
    expect(entries).toEqual([
      { rank: 1, username: 'ana', score: 700 },
      { rank: 2, username: 'bob', score: 200 },
    ]);
  });

  it('should_rank_players_by_sum_of_level_best_scores_when_level_based_game_has_no_level', async () => {
    // Arrange
    query.withProgress('ana', levels(100, 700)).withProgress('bob', levels(900, 200));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-fit' }));

    // Assert
    expect(entries).toEqual([
      { rank: 1, username: 'bob', score: 1100 },
      { rank: 2, username: 'ana', score: 800 },
    ]);
  });

  it('should_share_the_rank_when_players_tie', async () => {
    // Arrange
    query
      .withProgress('eve', endless(500))
      .withProgress('ana', endless(500))
      .withProgress('bob', endless(100));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-lines' }));

    // Assert
    expect(entries).toEqual([
      { rank: 1, username: 'ana', score: 500 },
      { rank: 1, username: 'eve', score: 500 },
      { rank: 3, username: 'bob', score: 100 },
    ]);
  });

  it('should_return_the_best_ten_when_limit_is_omitted', async () => {
    // Arrange
    for (let i = 1; i <= 12; i++) query.withProgress(`player${i}`, endless(i * 10));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-lines' }));

    // Assert
    expect(entries).toHaveLength(10);
    expect(entries[0]).toEqual({ rank: 1, username: 'player12', score: 120 });
  });

  it('should_return_at_most_limit_entries_when_limit_is_given', async () => {
    // Arrange
    for (let i = 1; i <= 5; i++) query.withProgress(`player${i}`, endless(i * 10));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-lines', limit: 3 }));

    // Assert
    expect(entries.map((entry) => entry.username)).toEqual(['player5', 'player4', 'player3']);
  });

  it('should_return_an_empty_ranking_when_level_has_no_scores', async () => {
    // Arrange
    query.withProgress('ana', levels(100));

    // Act
    const entries = await useCase.execute(request({ gameId: 'hexa-fit', level: 999 }));

    // Assert
    expect(entries).toEqual([]);
  });

  it('should_throw_validation_error_when_level_is_given_for_an_endless_game', async () => {
    // Arrange
    const input = { gameId: 'hexa-lines', level: 1 };

    // Act
    const execution = useCase.execute(request(input));

    // Assert
    await expect(execution).rejects.toThrow(InvalidLeaderboardQueryError);
  });

  it.each([
    ['level is 0', { level: 0 }],
    ['level is not an integer', { level: 1.5 }],
    ['limit is 0', { limit: 0 }],
    ['limit is above 100', { limit: 101 }],
    ['limit is not an integer', { limit: 2.5 }],
  ])('should_throw_validation_error_when_%s', async (_condition, overrides) => {
    // Arrange
    const input = { gameId: 'hexa-fit', ...overrides };

    // Act
    const execution = useCase.execute(request(input));

    // Assert
    await expect(execution).rejects.toThrow(InvalidLeaderboardQueryError);
  });

  it.each(['hexa-merge', 'Not A Game'])(
    'should_throw_game_not_found_when_game_is_%p',
    async (gameId) => {
      // Arrange
      const input = { gameId };

      // Act
      const execution = useCase.execute(request(input));

      // Assert
      await expect(execution).rejects.toThrow(GameNotFoundError);
    },
  );
});

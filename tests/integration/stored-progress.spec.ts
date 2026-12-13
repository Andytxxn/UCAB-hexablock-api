import { toGameId } from '../../src/domain/progress/game-id';
import { LevelRecord, LevelRecordProps } from '../../src/domain/progress/level-record';
import { PlayerProgress } from '../../src/domain/progress/player-progress';
import { DrizzleProgressRepository } from '../../src/infrastructure/persistence/drizzle-progress.repository';
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle-user.repository';
import { progressView } from '../support/views';
import { UserMother } from '../support/mothers/user-mother';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const ANA = '00000000-0000-4000-8000-000000000001';
const BRUNO = '00000000-0000-4000-8000-000000000002';
const FIT = toGameId('hexa-fit');
const SORT = toGameId('hexa-sort');

const progress = (gameId = FIT, highScore = 0, ...records: LevelRecordProps[]) =>
  PlayerProgress.create({ gameId, highScore, records: records.map((r) => LevelRecord.create(r)) });

const replaceWith = (next: PlayerProgress) => () => next;

describe('Progress stored in the database', () => {
  let database: TestDatabase;
  let repository: DrizzleProgressRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    const users = new DrizzleUserRepository(database.db);
    await users.save(UserMother.registered({ id: ANA, username: 'ana', email: 'ana@example.com' }));
    await users.save(
      UserMother.registered({ id: BRUNO, username: 'bruno', email: 'bruno@example.com' }),
    );
    repository = new DrizzleProgressRepository(database.db);
  });

  afterEach(async () => {
    await database.close();
  });

  it('should_load_empty_progress_when_nothing_is_stored', async () => {
    // Arrange
    const gameId = FIT;

    // Act
    const loaded = await repository.load(ANA, gameId);

    // Assert
    expect(progressView(loaded)).toEqual({ gameId: 'hexa-fit', highScore: 0, records: [] });
  });

  it('should_load_stored_progress_with_records_sorted_when_progress_was_updated', async () => {
    // Arrange
    const stored = progress(
      FIT,
      1200,
      { number: 2, stars: 1, bestScore: 400, completed: false },
      { number: 1, stars: 3, bestScore: 900, completed: true },
    );
    await repository.update(ANA, FIT, replaceWith(stored));

    // Act
    const loaded = await repository.load(ANA, FIT);

    // Assert
    expect(progressView(loaded)).toEqual(progressView(stored));
  });

  it('should_return_the_stored_progress_when_update_succeeds', async () => {
    // Arrange
    const next = progress(FIT, 300, { number: 1, stars: 2, bestScore: 300, completed: true });

    // Act
    const result = await repository.update(ANA, FIT, replaceWith(next));

    // Assert
    expect(progressView(result)).toEqual(progressView(next));
  });

  it('should_pass_the_stored_progress_to_change_when_progress_exists', async () => {
    // Arrange
    const first = progress(FIT, 100, { number: 1, stars: 1, bestScore: 100, completed: false });
    const second = progress(FIT, 50, { number: 2, stars: 3, bestScore: 50, completed: true });
    await repository.update(ANA, FIT, replaceWith(first));

    // Act
    await repository.update(ANA, FIT, (stored) => stored.merge(second));

    // Assert
    expect(progressView(await repository.load(ANA, FIT))).toEqual(
      progressView(first.merge(second)),
    );
  });

  it('should_store_exactly_the_returned_records_when_change_replaces_them', async () => {
    // Arrange
    const first = progress(FIT, 0, { number: 1, stars: 1, bestScore: 10, completed: false });
    await repository.update(ANA, FIT, replaceWith(first));
    const next = progress(FIT, 0, { number: 2, stars: 2, bestScore: 20, completed: true });

    // Act
    await repository.update(ANA, FIT, replaceWith(next));

    // Assert
    expect(progressView(await repository.load(ANA, FIT))).toEqual(progressView(next));
  });

  it('should_keep_progress_of_each_game_apart_when_user_plays_two_games', async () => {
    // Arrange
    const fit = progress(FIT, 0, { number: 1, stars: 3, bestScore: 900, completed: true });
    await repository.update(ANA, FIT, replaceWith(fit));

    // Act
    const sort = await repository.load(ANA, SORT);

    // Assert
    expect(progressView(sort)).toEqual({ gameId: 'hexa-sort', highScore: 0, records: [] });
  });

  it('should_keep_progress_of_each_user_apart_when_two_users_play_the_same_game', async () => {
    // Arrange
    await repository.update(ANA, FIT, replaceWith(progress(FIT, 999)));

    // Act
    const bruno = await repository.load(BRUNO, FIT);

    // Assert
    expect(bruno.highScore).toBe(0);
  });

  it('should_keep_stored_progress_when_change_throws', async () => {
    // Arrange
    const stored = progress(FIT, 700, { number: 1, stars: 2, bestScore: 700, completed: true });
    await repository.update(ANA, FIT, replaceWith(stored));
    const failingChange = () => {
      throw new Error('incoming progress is invalid');
    };

    // Act
    const update = repository.update(ANA, FIT, failingChange);

    // Assert
    await expect(update).rejects.toThrow('incoming progress is invalid');
    expect(progressView(await repository.load(ANA, FIT))).toEqual(progressView(stored));
  });

  it('should_keep_both_results_when_two_merges_of_the_same_level_run_concurrently', async () => {
    // Arrange
    const phone = progress(FIT, 100, { number: 1, stars: 3, bestScore: 10, completed: false });
    const tablet = progress(FIT, 50, { number: 1, stars: 1, bestScore: 900, completed: true });

    // Act
    await Promise.all([
      repository.update(ANA, FIT, (stored) => stored.merge(phone)),
      repository.update(ANA, FIT, (stored) => stored.merge(tablet)),
    ]);

    // Assert
    expect(progressView(await repository.load(ANA, FIT))).toEqual({
      gameId: 'hexa-fit',
      highScore: 100,
      records: [{ number: 1, stars: 3, bestScore: 900, completed: true }],
    });
  });
});

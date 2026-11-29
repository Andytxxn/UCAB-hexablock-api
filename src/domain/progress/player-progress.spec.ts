import { toGameId } from './game-id';
import { LevelRecord, LevelRecordProps } from './level-record';
import { PlayerProgress } from './player-progress';
import { InvalidProgressError, ProgressMismatchError } from './progress-errors';

const LINES = toGameId('hexa-lines');

const level = (number: number, stars: number, bestScore: number, completed = false) =>
  LevelRecord.create({ number, stars, bestScore, completed });

const progress = (highScore: number, ...records: LevelRecord[]) =>
  PlayerProgress.create({ gameId: LINES, highScore, records });

/** Public data of a progress, so results can be compared with toEqual. */
const view = (
  p: PlayerProgress,
): { gameId: string; highScore: number; records: LevelRecordProps[] } => ({
  gameId: p.gameId,
  highScore: p.highScore,
  records: p.records.map((r) => ({
    number: r.number,
    stars: r.stars,
    bestScore: r.bestScore,
    completed: r.completed,
  })),
});

describe('PlayerProgress.create', () => {
  it('should_sort_records_by_level_number_when_created_unordered', () => {
    // Arrange
    const records = [level(3, 1, 30), level(1, 2, 10), level(2, 0, 20)];

    // Act
    const created = progress(0, ...records);

    // Assert
    expect(created.records.map((r) => r.number)).toEqual([1, 2, 3]);
  });

  it.each([
    { field: 'negative high score', highScore: -1, records: [] },
    { field: 'fractional high score', highScore: 1.5, records: [] },
    {
      field: 'two records for one level',
      highScore: 0,
      records: [level(1, 1, 100), level(1, 3, 900)],
    },
  ])('should_throw_invalid_progress_when_values_are_invalid ($field)', ({ highScore, records }) => {
    // Arrange
    const props = { gameId: LINES, highScore, records };

    // Act
    const create = () => PlayerProgress.create(props);

    // Assert
    expect(create).toThrow(InvalidProgressError);
  });

  it('should_have_zero_high_score_and_no_records_when_progress_is_empty', () => {
    // Arrange
    const gameId = toGameId('hexa-sort');

    // Act
    const empty = PlayerProgress.empty(gameId);

    // Assert
    expect(view(empty)).toEqual({ gameId: 'hexa-sort', highScore: 0, records: [] });
  });
});

describe('PlayerProgress.merge', () => {
  it('should_keep_highest_high_score_when_merging', () => {
    // Arrange
    const local = progress(1200);
    const remote = progress(800);

    // Act
    const merged = local.merge(remote);

    // Assert
    expect(merged.highScore).toBe(1200);
  });

  it('should_keep_highest_stars_and_best_score_when_level_exists_on_both_sides', () => {
    // Arrange
    const local = progress(0, level(1, 3, 500));
    const remote = progress(0, level(1, 1, 900));

    // Act
    const merged = local.merge(remote);

    // Assert
    expect(view(merged).records).toEqual([
      { number: 1, stars: 3, bestScore: 900, completed: false },
    ]);
  });

  it('should_mark_level_completed_when_completed_on_either_side', () => {
    // Arrange
    const local = progress(0, level(1, 2, 300, false));
    const remote = progress(0, level(1, 2, 300, true));

    // Act
    const merged = local.merge(remote);

    // Assert
    expect(merged.records[0]?.completed).toBe(true);
  });

  it('should_keep_level_when_it_exists_on_only_one_side', () => {
    // Arrange
    const local = progress(0, level(1, 3, 1200, true));
    const remote = progress(0, level(2, 1, 400));

    // Act
    const merged = local.merge(remote);

    // Assert
    expect(view(merged).records).toEqual([
      { number: 1, stars: 3, bestScore: 1200, completed: true },
      { number: 2, stars: 1, bestScore: 400, completed: false },
    ]);
  });

  it('should_not_change_progress_when_merging_with_empty_on_either_side', () => {
    // Arrange
    const local = progress(1500, level(1, 3, 1200, true), level(2, 1, 400));
    const empty = PlayerProgress.empty(LINES);

    // Act
    const results = [local.merge(empty), empty.merge(local)];

    // Assert
    expect(results.map(view)).toEqual([view(local), view(local)]);
  });

  it('should_return_same_result_when_merge_order_is_swapped', () => {
    // Arrange
    const a = progress(900, level(1, 3, 500), level(3, 0, 50));
    const b = progress(1100, level(1, 1, 900, true), level(2, 2, 700));

    // Act
    const results = [a.merge(b), b.merge(a)];

    // Assert
    expect(view(results[0])).toEqual(view(results[1]));
  });

  it('should_not_change_result_when_merge_is_applied_twice', () => {
    // Arrange
    const a = progress(900, level(1, 3, 500));
    const b = progress(1100, level(1, 1, 900, true), level(2, 2, 700));
    const once = a.merge(b);

    // Act
    const twice = once.merge(b);

    // Assert
    expect(view(twice)).toEqual(view(once));
  });

  it('should_return_same_progress_when_merged_with_itself', () => {
    // Arrange
    const a = progress(700, level(1, 2, 300, true), level(4, 0, 0));

    // Act
    const merged = a.merge(a);

    // Assert
    expect(view(merged)).toEqual(view(a));
  });

  it('should_throw_progress_mismatch_when_merging_progress_of_different_games', () => {
    // Arrange
    const lines = progress(100);
    const fit = PlayerProgress.empty(toGameId('hexa-fit'));

    // Act
    const merge = () => lines.merge(fit);

    // Assert
    expect(merge).toThrow(ProgressMismatchError);
  });
});

describe('PlayerProgress.recordFor', () => {
  it('should_return_record_when_level_has_been_played', () => {
    // Arrange
    const played = progress(0, level(1, 3, 1200, true), level(2, 1, 400));

    // Act
    const record = played.recordFor(2);

    // Assert
    expect(record?.bestScore).toBe(400);
  });

  it('should_return_null_when_level_has_no_record', () => {
    // Arrange
    const played = progress(0, level(1, 3, 1200, true));

    // Act
    const record = played.recordFor(2);

    // Assert
    expect(record).toBeNull();
  });
});

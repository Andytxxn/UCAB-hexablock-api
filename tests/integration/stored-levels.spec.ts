import { toGameId } from '../../src/domain/progress/game-id';
import { DrizzleLevelRepository } from '../../src/infrastructure/persistence/drizzle-level.repository';
import { LevelMother } from '../support/mothers/level-mother';
import { levelView } from '../support/views';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const FIT = toGameId('hexa-fit');

describe('Levels stored in the database', () => {
  let database: TestDatabase;
  let repository: DrizzleLevelRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    repository = new DrizzleLevelRepository(database.db);
  });

  afterEach(async () => {
    await database.close();
  });

  it('should_return_the_levels_of_the_game_sorted_by_number_when_saved_out_of_order', async () => {
    // Arrange
    await repository.save(LevelMother.of({ number: 3 }));
    await repository.save(LevelMother.of({ gameId: 'hexa-sort', number: 2 }));
    await repository.save(LevelMother.of({ number: 1 }));

    // Act
    const levels = await repository.findAll(FIT);

    // Assert
    expect(levels.map((level) => level.id)).toEqual(['hexa-fit-1', 'hexa-fit-3']);
  });

  it('should_return_the_data_exactly_as_saved_when_it_is_nested', async () => {
    // Arrange
    const data = {
      figure: [
        { q: 0, r: 0 },
        { q: 1, r: -1 },
      ],
      pieces: [{ cells: [{ q: 0, r: 0 }], color: 'color1' }],
      notes: null,
      rotatable: false,
    };
    await repository.save(LevelMother.of({ number: 2, difficulty: 'hard', data }));

    // Act
    const level = await repository.findByNumber(FIT, 2);

    // Assert
    expect(level && levelView(level)).toEqual({
      id: 'hexa-fit-2',
      gameId: 'hexa-fit',
      number: 2,
      difficulty: 'hard',
      data,
    });
  });

  it('should_return_null_when_the_game_has_no_level_with_that_number', async () => {
    // Arrange
    await repository.save(LevelMother.of({ gameId: 'hexa-sort', number: 1 }));

    // Act
    const level = await repository.findByNumber(FIT, 1);

    // Assert
    expect(level).toBeNull();
  });

  it('should_report_created_when_the_number_is_new', async () => {
    // Arrange
    const level = LevelMother.of({ number: 1 });

    // Act
    const outcome = await repository.save(level);

    // Assert
    expect(outcome).toBe('created');
  });

  it('should_replace_the_level_and_report_replaced_when_the_number_exists', async () => {
    // Arrange
    await repository.save(LevelMother.of({ number: 1, difficulty: 'easy', data: { goals: 1 } }));

    // Act
    const outcome = await repository.save(
      LevelMother.of({ number: 1, difficulty: 'medium', data: { goals: 4 } }),
    );

    // Assert
    expect(outcome).toBe('replaced');
    const levels = await repository.findAll(FIT);
    expect(levels.map(levelView)).toEqual([
      { id: 'hexa-fit-1', gameId: 'hexa-fit', number: 1, difficulty: 'medium', data: { goals: 4 } },
    ]);
  });
});

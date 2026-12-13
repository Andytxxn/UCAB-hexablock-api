import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readLevelFiles } from '../../src/infrastructure/levels/level-files';

describe('Level files: reading the level folder', () => {
  let folder: string;

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'levels-'));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  const writeLevel = async (gameId: string, fileName: string, content: unknown) => {
    await mkdir(join(folder, gameId), { recursive: true });
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    await writeFile(join(folder, gameId, fileName), text);
  };

  it('should_use_the_folder_as_game_and_every_other_field_as_data_when_reading_a_level', async () => {
    // Arrange
    await writeLevel('hexa-sort', '01.json', {
      id: 'hexa-sort-01',
      number: 1,
      difficulty: 'easy',
      goals: 2,
      colors: ['color1', 'color6'],
    });

    // Act
    const levels = await readLevelFiles(folder);

    // Assert
    expect(levels).toEqual([
      {
        gameId: 'hexa-sort',
        number: 1,
        difficulty: 'easy',
        data: { goals: 2, colors: ['color1', 'color6'] },
      },
    ]);
  });

  it('should_return_levels_sorted_by_game_and_number_when_several_folders_have_files', async () => {
    // Arrange
    await writeLevel('hexa-sort', '02.json', { number: 2, difficulty: 'easy' });
    await writeLevel('hexa-sort', '10.json', { number: 10, difficulty: 'hard' });
    await writeLevel('hexa-fit', '01.json', { number: 1, difficulty: 'easy' });
    await writeLevel('hexa-sort', '01.json', { number: 1, difficulty: 'easy' });

    // Act
    const levels = await readLevelFiles(folder);

    // Assert
    expect(levels.map((level) => `${level.gameId}/${level.number}`)).toEqual([
      'hexa-fit/1',
      'hexa-sort/1',
      'hexa-sort/2',
      'hexa-sort/10',
    ]);
  });

  it('should_skip_files_that_are_not_json_when_reading_the_folder', async () => {
    // Arrange
    await writeFile(join(folder, 'README.md'), '# Levels');
    await writeLevel('hexa-fit', 'notes.txt', 'not a level');
    await writeLevel('hexa-fit', '01.json', { number: 1, difficulty: 'easy' });

    // Act
    const levels = await readLevelFiles(folder);

    // Assert
    expect(levels).toHaveLength(1);
  });

  it('should_fail_naming_the_file_when_its_number_does_not_match_the_file_name', async () => {
    // Arrange
    await writeLevel('hexa-fit', '03.json', { number: 4, difficulty: 'easy' });

    // Act
    const reading = readLevelFiles(folder);

    // Assert
    await expect(reading).rejects.toThrow(/hexa-fit[\\/]03\.json.*number 4/);
  });

  it('should_fail_naming_the_file_when_it_is_not_valid_json', async () => {
    // Arrange
    await writeLevel('hexa-fit', '01.json', '{ "number": 1,');

    // Act
    const reading = readLevelFiles(folder);

    // Assert
    await expect(reading).rejects.toThrow(/hexa-fit[\\/]01\.json/);
  });

  it('should_fail_naming_the_file_when_it_is_not_a_json_object', async () => {
    // Arrange
    await writeLevel('hexa-fit', '01.json', [1, 2]);

    // Act
    const reading = readLevelFiles(folder);

    // Assert
    await expect(reading).rejects.toThrow(/hexa-fit[\\/]01\.json.*JSON object/);
  });
});

import { readDatabaseSettings } from '../../src/main/database-settings';

describe('Database settings: which database the environment selects', () => {
  it('should_use_postgres_when_database_url_is_set', () => {
    // Arrange
    const env = { DATABASE_URL: 'postgres://app@db:5432/hexablock', PGLITE_DATA_DIR: './ignored' };

    // Act
    const settings = readDatabaseSettings(env);

    // Assert
    expect(settings).toEqual({ kind: 'postgres', url: 'postgres://app@db:5432/hexablock' });
  });

  it('should_use_pglite_in_the_given_folder_when_only_pglite_data_dir_is_set', () => {
    // Arrange
    const env = { PGLITE_DATA_DIR: './somewhere/else' };

    // Act
    const settings = readDatabaseSettings(env);

    // Assert
    expect(settings).toEqual({ kind: 'pglite', dataDir: './somewhere/else' });
  });

  it('should_use_pglite_in_the_default_local_folder_when_nothing_is_set', () => {
    // Arrange
    const env = {};

    // Act
    const settings = readDatabaseSettings(env);

    // Assert
    expect(settings).toEqual({ kind: 'pglite', dataDir: './.data/pglite' });
  });
});

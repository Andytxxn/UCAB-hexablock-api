import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { connectDatabase, migrateDatabase } from '../../src/infrastructure/persistence/database';
import { levelDefinitions, users } from '../../src/infrastructure/persistence/schema';

// Opening an on-disk PGlite twice takes about 5 s alone, but up to ~19 s (and once over 30 s) while
// every worker of the full suite boots its own PGlite at the same time. The test checks persistence,
// not speed, so the limit leaves room for that contention instead of failing at random.
jest.setTimeout(120_000);

describe('Database connection: PGlite or PostgreSQL', () => {
  let dataDir: string;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), 'hexablock-pglite-'));
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  it('should_keep_saved_users_when_reconnecting_to_the_same_pglite_folder', async () => {
    // Arrange
    const first = await connectDatabase({ kind: 'pglite', dataDir });
    await first.db.insert(users).values({
      id: '00000000-0000-4000-8000-000000000001',
      username: 'hexa',
      email: 'hexa@example.com',
      passwordHash: '$argon2id$fake',
    });
    await first.close();

    // Act
    const second = await connectDatabase({ kind: 'pglite', dataDir });
    const rows = await second.db.select().from(users);
    await second.close();

    // Assert
    expect(rows.map((r) => r.username)).toEqual(['hexa']);
  });

  it('should_create_the_pglite_folder_when_its_parent_folders_do_not_exist', async () => {
    // Arrange
    const nestedDataDir = join(dataDir, 'missing', 'pglite');

    // Act
    const connection = await connectDatabase({ kind: 'pglite', dataDir: nestedDataDir });
    const rows = await connection.db.select().from(users);
    await connection.close();

    // Assert
    expect(rows).toEqual([]);
  });

  it('should_start_with_an_empty_migrated_schema_when_pglite_has_no_folder', async () => {
    // Arrange
    const connection = await connectDatabase({ kind: 'pglite' });

    // Act
    const rows = await connection.db.select().from(users);
    await connection.close();

    // Assert
    expect(rows).toEqual([]);
  });
});

describe('Database migrations', () => {
  let dataDir: string;

  beforeEach(async () => {
    dataDir = await mkdtemp(join(tmpdir(), 'hexablock-pglite-'));
  });

  afterEach(async () => {
    await rm(dataDir, { recursive: true, force: true });
  });

  it('should_leave_a_usable_schema_when_migrating_an_empty_database_twice', async () => {
    // Arrange
    const settings = { kind: 'pglite', dataDir } as const;
    await migrateDatabase(settings);

    // Act
    await migrateDatabase(settings);

    // Assert
    const connection = await connectDatabase(settings);
    const rows = await connection.db.select().from(levelDefinitions);
    await connection.close();
    expect(rows).toEqual([]);
  });

  it('should_reject_when_the_postgres_server_cannot_be_reached', async () => {
    // Arrange
    const settings = {
      kind: 'postgres',
      url: 'postgres://user:secret@127.0.0.1:1/hexablock',
    } as const;

    // Act
    const migration = migrateDatabase(settings);

    // Assert
    await expect(migration).rejects.toThrow();
  });
});

import { users } from '../../src/infrastructure/persistence/schema';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const UNIQUE_VIOLATION = '23505';
const INVALID_TEXT_REPRESENTATION = '22P02';

function row(overrides: Partial<typeof users.$inferInsert> = {}): typeof users.$inferInsert {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    username: 'hexa',
    email: 'hexa@example.com',
    passwordHash: '$argon2id$fake',
    ...overrides,
  };
}

describe('users table', () => {
  let database: TestDatabase;

  beforeEach(async () => {
    database = await createTestDatabase();
  });

  afterEach(async () => {
    await database.close();
  });

  it('should_default_role_to_player_when_role_is_omitted', async () => {
    // Arrange
    const newUser = row();

    // Act
    const [inserted] = await database.db.insert(users).values(newUser).returning();

    // Assert
    expect(inserted.role).toBe('player');
    expect(inserted.createdAt).toBeInstanceOf(Date);
  });

  it('should_reject_second_user_when_email_is_repeated', async () => {
    // Arrange
    await database.db.insert(users).values(row());
    const duplicate = row({ id: '00000000-0000-4000-8000-000000000002', username: 'other' });

    // Act
    const insert = database.db.insert(users).values(duplicate);

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it('should_reject_second_user_when_username_differs_only_in_case', async () => {
    // Arrange
    await database.db.insert(users).values(row());
    const duplicate = row({
      id: '00000000-0000-4000-8000-000000000002',
      username: 'HEXA',
      email: 'other@example.com',
    });

    // Act
    const insert = database.db.insert(users).values(duplicate);

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: UNIQUE_VIOLATION } });
  });

  it('should_reject_user_when_role_is_unknown', async () => {
    // Arrange
    const invalid = { ...row(), role: 'superuser' as 'admin' };

    // Act
    const insert = database.db.insert(users).values(invalid);

    // Assert
    await expect(insert).rejects.toMatchObject({ cause: { code: INVALID_TEXT_REPRESENTATION } });
  });
});

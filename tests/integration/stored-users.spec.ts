import { ChangeUserRoleUseCase } from '../../src/application/use-cases/change-user-role.use-case';
import { LoginUseCase } from '../../src/application/use-cases/login.use-case';
import { RegisterUserUseCase } from '../../src/application/use-cases/register-user.use-case';
import { Email } from '../../src/domain/user/email';
import { EmailAlreadyTakenError, UsernameAlreadyTakenError } from '../../src/domain/user/errors';
import { Username } from '../../src/domain/user/username';
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle-user.repository';
import { FakePasswordHasher } from '../support/doubles/fake-password-hasher';
import { FakeTokenService } from '../support/doubles/fake-token-service';
import { FixedClock } from '../support/doubles/fixed-clock';
import { UserMother } from '../support/mothers/user-mother';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

const ID_1 = '00000000-0000-4000-8000-000000000001';
const ID_2 = '00000000-0000-4000-8000-000000000002';

describe('Users stored in the database', () => {
  let database: TestDatabase;
  let repository: DrizzleUserRepository;

  beforeEach(async () => {
    database = await createTestDatabase();
    repository = new DrizzleUserRepository(database.db);
  });

  afterEach(async () => {
    await database.close();
  });

  it('should_return_saved_user_when_found_by_email', async () => {
    // Arrange
    await repository.save(
      UserMother.registered({
        id: ID_1,
        username: 'Hexa',
        email: 'hexa@example.com',
        passwordHash: 'h1',
      }),
    );

    // Act
    const found = await repository.findByEmail(Email.create('hexa@example.com'));

    // Assert
    expect(found).not.toBeNull();
    expect(found!.id).toBe(ID_1);
    expect(found!.username.value).toBe('Hexa');
    expect(found!.email.value).toBe('hexa@example.com');
    expect(found!.passwordHash).toBe('h1');
    expect(found!.role).toBe('player');
    expect(found!.createdAt).toEqual(new Date('2026-01-01T00:00:00.000Z'));
  });

  it('should_return_null_when_email_is_not_registered', async () => {
    // Arrange
    await repository.save(UserMother.registered({ id: ID_1 }));

    // Act
    const found = await repository.findByEmail(Email.create('nobody@example.com'));

    // Assert
    expect(found).toBeNull();
  });

  it('should_find_user_when_username_differs_only_in_case', async () => {
    // Arrange
    await repository.save(UserMother.registered({ id: ID_1, username: 'Hexa' }));

    // Act
    const found = await repository.findByUsername(Username.create('hEXA'));

    // Assert
    expect(found?.id).toBe(ID_1);
  });

  it('should_return_null_when_username_is_not_registered', async () => {
    // Arrange
    await repository.save(UserMother.registered({ id: ID_1, username: 'Hexa' }));

    // Act
    const found = await repository.findByUsername(Username.create('other'));

    // Assert
    expect(found).toBeNull();
  });

  it('should_throw_email_already_taken_when_saving_a_registered_email', async () => {
    // Arrange
    await repository.save(
      UserMother.registered({ id: ID_1, username: 'first', email: 'hexa@example.com' }),
    );
    const duplicate = UserMother.registered({
      id: ID_2,
      username: 'second',
      email: 'hexa@example.com',
    });

    // Act
    const save = repository.save(duplicate);

    // Assert
    await expect(save).rejects.toThrow(EmailAlreadyTakenError);
  });

  it('should_throw_username_already_taken_when_saving_a_username_that_differs_only_in_case', async () => {
    // Arrange
    await repository.save(
      UserMother.registered({ id: ID_1, username: 'Hexa', email: 'first@example.com' }),
    );
    const duplicate = UserMother.registered({
      id: ID_2,
      username: 'HEXA',
      email: 'second@example.com',
    });

    // Act
    const save = repository.save(duplicate);

    // Assert
    await expect(save).rejects.toThrow(UsernameAlreadyTakenError);
  });

  it('should_log_in_with_registered_credentials_when_use_cases_share_the_real_repository', async () => {
    // Arrange
    const hasher = new FakePasswordHasher();
    const tokens = new FakeTokenService();
    const register = new RegisterUserUseCase(
      repository,
      hasher,
      tokens,
      { next: () => ID_1 },
      new FixedClock(),
    );
    const login = new LoginUseCase(repository, hasher, tokens);
    await register.execute({ username: 'Hexa', email: 'hexa@example.com', password: 'secret123' });

    // Act
    const result = await login.execute({ email: 'HEXA@example.com', password: 'secret123' });

    // Assert
    expect(result.userId).toBe(ID_1);
    expect(result.username).toBe('Hexa');
  });

  it('should_persist_only_that_users_role_when_the_role_is_changed', async () => {
    // Arrange
    await repository.save(
      UserMother.registered({ id: ID_1, username: 'ana', email: 'ana@example.com' }),
    );
    await repository.save(
      UserMother.registered({ id: ID_2, username: 'bruno', email: 'bruno@example.com' }),
    );
    const changeRole = new ChangeUserRoleUseCase(repository);

    // Act
    await changeRole.execute({ email: 'ana@example.com', role: 'admin' });

    // Assert
    expect((await repository.findByEmail(Email.create('ana@example.com')))?.role).toBe('admin');
    expect((await repository.findByEmail(Email.create('bruno@example.com')))?.role).toBe('player');
  });
});

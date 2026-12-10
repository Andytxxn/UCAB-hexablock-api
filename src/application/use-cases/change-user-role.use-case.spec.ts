import { Email } from '../../domain/user/email';
import { InvalidUserDataError, UserNotFoundError } from '../../domain/user/errors';
import { InMemoryUserRepository } from '../../../tests/support/doubles/in-memory-user.repository';
import { buildUser } from '../../../tests/support/doubles/user.fixture';
import { ChangeUserRoleUseCase } from './change-user-role.use-case';

const ANA = 'ana@example.com';

describe('ChangeUserRoleUseCase', () => {
  let users: InMemoryUserRepository;
  let useCase: ChangeUserRoleUseCase;

  beforeEach(async () => {
    users = new InMemoryUserRepository();
    await users.save(buildUser({ id: 'user-ana', username: 'ana', email: ANA }));
    useCase = new ChangeUserRoleUseCase(users);
  });

  const storedRole = async (email: string) => (await users.findByEmail(Email.create(email)))?.role;

  it('should_store_and_return_the_admin_role_when_a_player_is_promoted', async () => {
    // Arrange
    const request = { email: ANA, role: 'admin' };

    // Act
    const user = await useCase.execute(request);

    // Assert
    expect(user.role).toBe('admin');
    expect(await storedRole(ANA)).toBe('admin');
  });

  it('should_store_the_player_role_when_an_admin_is_demoted', async () => {
    // Arrange
    await useCase.execute({ email: ANA, role: 'admin' });

    // Act
    await useCase.execute({ email: ANA, role: 'player' });

    // Assert
    expect(await storedRole(ANA)).toBe('player');
  });

  it('should_find_the_user_when_the_email_differs_in_case_and_spaces', async () => {
    // Arrange
    const request = { email: '  ANA@Example.com ', role: 'admin' };

    // Act
    const user = await useCase.execute(request);

    // Assert
    expect(user.id).toBe('user-ana');
  });

  it('should_throw_user_not_found_when_no_user_has_the_email', async () => {
    // Arrange
    const request = { email: 'nobody@example.com', role: 'admin' };

    // Act
    const execution = useCase.execute(request);

    // Assert
    await expect(execution).rejects.toThrow(UserNotFoundError);
  });

  it.each([
    ['role is unknown', { email: ANA, role: 'owner' }],
    ['email is malformed', { email: 'not-an-email', role: 'admin' }],
  ])('should_throw_invalid_user_data_and_keep_the_role_when_%s', async (_condition, request) => {
    // Arrange
    const invalid = request;

    // Act
    const execution = useCase.execute(invalid);

    // Assert
    await expect(execution).rejects.toThrow(InvalidUserDataError);
    expect(await storedRole(ANA)).toBe('player');
  });
});

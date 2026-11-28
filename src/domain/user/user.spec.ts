import { Email } from './email';
import { User } from './user';
import { Username } from './username';

describe('User', () => {
  it('should_create_player_with_given_data_when_user_registers', () => {
    // Arrange
    const createdAt = new Date('2026-11-28T10:00:00.000Z');
    const data = {
      id: 'user-1',
      username: Username.create('hexa'),
      email: Email.create('hexa@example.com'),
      passwordHash: 'hashed:secret123',
      createdAt,
    };

    // Act
    const user = User.register(data);

    // Assert
    expect(user.id).toBe('user-1');
    expect(user.username.value).toBe('hexa');
    expect(user.email.value).toBe('hexa@example.com');
    expect(user.passwordHash).toBe('hashed:secret123');
    expect(user.role).toBe('player');
    expect(user.createdAt).toEqual(createdAt);
  });

  it('should_keep_stored_role_when_user_is_restored', () => {
    // Arrange
    const stored = {
      id: 'user-2',
      username: Username.create('boss'),
      email: Email.create('boss@example.com'),
      passwordHash: 'hashed:boss-pass',
      role: 'admin' as const,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    // Act
    const user = User.restore(stored);

    // Assert
    expect(user.role).toBe('admin');
    expect(user.id).toBe('user-2');
  });
});

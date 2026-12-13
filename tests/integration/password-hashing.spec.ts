import { Argon2PasswordHasher } from '../../src/infrastructure/security/argon2-password-hasher';

describe('Password hashing with argon2', () => {
  const hasher = new Argon2PasswordHasher();

  it('should_verify_password_when_it_matches_its_hash', async () => {
    // Arrange
    const hash = await hasher.hash('secret123');

    // Act
    const matches = await hasher.verify('secret123', hash);

    // Assert
    expect(matches).toBe(true);
  });

  it('should_reject_password_when_it_differs_from_the_hashed_one', async () => {
    // Arrange
    const hash = await hasher.hash('secret123');

    // Act
    const matches = await hasher.verify('secret124', hash);

    // Assert
    expect(matches).toBe(false);
  });

  it('should_produce_argon2id_hash_without_plain_text_when_password_is_hashed', async () => {
    // Arrange
    const plain = 'secret123';

    // Act
    const hash = await hasher.hash(plain);

    // Assert
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(hash).not.toContain(plain);
  });

  it('should_produce_different_hashes_when_same_password_is_hashed_twice', async () => {
    // Arrange
    const first = await hasher.hash('secret123');

    // Act
    const second = await hasher.hash('secret123');

    // Assert
    expect(second).not.toBe(first);
  });

  it('should_reject_password_when_stored_hash_is_not_an_argon2_hash', async () => {
    // Arrange
    const corruptHash = 'not-a-hash';

    // Act
    const matches = await hasher.verify('secret123', corruptHash);

    // Assert
    expect(matches).toBe(false);
  });
});

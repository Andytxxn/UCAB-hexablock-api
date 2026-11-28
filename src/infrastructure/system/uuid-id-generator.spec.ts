import { UuidIdGenerator } from './uuid-id-generator';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('UuidIdGenerator', () => {
  it('should_return_a_uuid_v4_when_an_id_is_requested', () => {
    // Arrange
    const ids = new UuidIdGenerator();

    // Act
    const id = ids.next();

    // Assert
    expect(id).toMatch(UUID_V4);
  });

  it('should_return_different_ids_when_called_twice', () => {
    // Arrange
    const ids = new UuidIdGenerator();
    const first = ids.next();

    // Act
    const second = ids.next();

    // Assert
    expect(second).not.toBe(first);
  });
});

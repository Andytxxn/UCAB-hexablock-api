import { requireEnv } from '../../src/main/env';

describe('Required settings: what the API cannot start without', () => {
  it('should_return_the_value_when_the_variable_is_set', () => {
    // Arrange
    const env = { JWT_SECRET: 'abc' };

    // Act
    const value = requireEnv(env, 'JWT_SECRET');

    // Assert
    expect(value).toBe('abc');
  });

  it.each([{}, { JWT_SECRET: '' }])(
    'should_throw_naming_the_variable_when_it_is_missing_or_empty (%p)',
    (env) => {
      // Arrange
      const read = () => requireEnv(env, 'JWT_SECRET');

      // Act & Assert
      expect(read).toThrow('JWT_SECRET');
    },
  );
});

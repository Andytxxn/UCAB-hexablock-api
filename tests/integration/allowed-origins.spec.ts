import { readCorsOrigins } from '../../src/main/cors';

describe('Allowed origins: which sites may call the API (CORS)', () => {
  it('should_return_each_origin_trimmed_when_the_variable_lists_several', () => {
    // Arrange
    const env = { CORS_ORIGINS: 'http://localhost:8081, https://hexablock.example ' };

    // Act
    const origins = readCorsOrigins(env);

    // Assert
    expect(origins).toEqual(['http://localhost:8081', 'https://hexablock.example']);
  });

  it('should_ignore_empty_entries_when_the_list_has_stray_commas', () => {
    // Arrange
    const env = { CORS_ORIGINS: ',http://localhost:8081,, ,' };

    // Act
    const origins = readCorsOrigins(env);

    // Assert
    expect(origins).toEqual(['http://localhost:8081']);
  });

  it.each([{}, { CORS_ORIGINS: '' }])(
    'should_allow_no_origin_when_the_variable_is_missing_or_empty (%p)',
    (env) => {
      // Arrange
      const read = () => readCorsOrigins(env);

      // Act
      const origins = read();

      // Assert
      expect(origins).toEqual([]);
    },
  );
});

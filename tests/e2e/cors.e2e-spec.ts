import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { setupCors } from '../../src/main/cors';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

jest.setTimeout(30_000);

const ALLOWED_ORIGIN = 'http://localhost:8081';
const OTHER_ORIGIN = 'http://evil.example';

describe('CORS (e2e)', () => {
  let database: TestDatabase;
  let app: INestApplication<App>;

  beforeEach(async () => {
    database = await createTestDatabase();
    app = await startTestApp(database, new Map(), (nest) =>
      setupCors(nest, [ALLOWED_ORIGIN, 'https://hexablock.example']),
    );
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  const preflight = (origin: string) =>
    request(app.getHttpServer())
      .options('/games/hexa-lines/progress')
      .set('Origin', origin)
      .set('Access-Control-Request-Method', 'PUT')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

  it('should_allow_the_origin_and_the_authorization_header_when_preflight_comes_from_an_allowed_origin', async () => {
    // Arrange
    const origin = ALLOWED_ORIGIN;

    // Act
    const response = await preflight(origin);

    // Assert
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
    expect(response.headers['access-control-allow-methods']).toContain('PUT');
    expect(response.headers['access-control-allow-headers']?.toLowerCase()).toContain(
      'authorization',
    );
  });

  it('should_not_allow_the_origin_when_preflight_comes_from_an_origin_not_in_the_list', async () => {
    // Arrange
    const origin = OTHER_ORIGIN;

    // Act
    const response = await preflight(origin);

    // Assert
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});

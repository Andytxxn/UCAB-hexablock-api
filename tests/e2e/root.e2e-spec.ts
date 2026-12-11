import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { setupSwagger } from '../../src/main/swagger';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

jest.setTimeout(30_000);

describe('API root (e2e)', () => {
  let database: TestDatabase;
  let app: INestApplication<App>;

  beforeEach(async () => {
    database = await createTestDatabase();
    app = await startTestApp(database, new Map(), setupSwagger);
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  it('should_point_to_the_docs_and_the_health_check_when_the_root_is_requested', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      name: 'HexaBlock Suite API',
      docs: '/docs',
      health: '/health',
    });
  });
});

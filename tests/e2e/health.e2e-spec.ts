import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { setupSwagger } from '../../src/main/swagger';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

jest.setTimeout(30_000);

describe('Health check (e2e)', () => {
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

  it('should_answer_ok_without_a_token_when_the_api_is_running', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/health');

    // Assert
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('should_document_the_health_check_when_document_is_requested', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/docs-json');

    // Assert
    const document = response.body as { paths: Record<string, { get?: { responses: object } }> };
    expect(Object.keys(document.paths['/health']?.get?.responses ?? {})).toEqual(['200']);
  });
});

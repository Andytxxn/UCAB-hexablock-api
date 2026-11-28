import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { setupSwagger } from '../../src/main/swagger';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/test-database';

jest.setTimeout(30_000);

interface OpenApiOperation {
  responses: Record<string, unknown>;
  requestBody: { content: { 'application/json': { schema: { $ref: string } } } };
}

interface OpenApiDocument {
  paths: Record<string, { post: OpenApiOperation }>;
  components: {
    schemas: Record<string, { required?: string[]; properties: Record<string, unknown> }>;
  };
}

describe('OpenAPI documentation (e2e)', () => {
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

  const openApi = async () =>
    (await request(app.getHttpServer()).get('/docs-json')).body as OpenApiDocument;

  it('should_document_register_success_validation_and_conflict_responses_when_document_is_requested', async () => {
    // Arrange
    const path = '/auth/register';

    // Act
    const document = await openApi();

    // Assert
    expect(Object.keys(document.paths[path].post.responses).sort()).toEqual(['201', '400', '409']);
  });

  it('should_document_login_success_validation_and_credentials_responses_when_document_is_requested', async () => {
    // Arrange
    const path = '/auth/login';

    // Act
    const document = await openApi();

    // Assert
    expect(Object.keys(document.paths[path].post.responses).sort()).toEqual(['200', '400', '401']);
  });

  it('should_document_register_body_with_its_required_fields_when_document_is_requested', async () => {
    // Arrange
    const path = '/auth/register';

    // Act
    const document = await openApi();

    // Assert
    const ref = document.paths[path].post.requestBody.content['application/json'].schema.$ref;
    const schema = document.components.schemas[ref.split('/').pop()!];
    expect(schema.required?.sort()).toEqual(['email', 'password', 'username']);
    expect(schema.properties.username).toMatchObject({ minLength: 3, maxLength: 20 });
    expect(schema.properties.password).toMatchObject({ minLength: 8, maxLength: 128 });
  });

  it('should_serve_swagger_ui_when_docs_page_is_requested', async () => {
    // Arrange
    const server = app.getHttpServer();

    // Act
    const response = await request(server).get('/docs');

    // Assert
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
  });
});

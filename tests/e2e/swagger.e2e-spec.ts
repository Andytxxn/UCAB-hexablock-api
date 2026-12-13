import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { setupSwagger } from '../../src/main/swagger';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

jest.setTimeout(30_000);

interface OpenApiParameter {
  name: string;
  in: string;
  required: boolean;
  schema: Record<string, unknown>;
}

interface OpenApiOperation {
  responses: Record<
    string,
    { content?: { 'application/json': { schema: { items?: { $ref: string } } } } }
  >;
  parameters?: OpenApiParameter[];
  requestBody: { content: { 'application/json': { schema: { $ref: string } } } };
  security?: Record<string, string[]>[];
}

interface OpenApiSchema {
  required?: string[];
  properties: Record<string, { items?: { $ref: string } } & Record<string, unknown>>;
}

interface OpenApiDocument {
  paths: Record<string, Record<'get' | 'post' | 'put', OpenApiOperation>>;
  components: {
    schemas: Record<string, OpenApiSchema>;
    securitySchemes?: Record<string, unknown>;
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

  it('should_declare_a_bearer_jwt_scheme_when_document_is_requested', async () => {
    // Arrange
    const expected = { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' };

    // Act
    const document = await openApi();

    // Assert
    expect(document.components.securitySchemes?.bearer).toMatchObject(expected);
  });

  const LEADERBOARD = '/games/{gameId}/leaderboard';

  it('should_require_the_bearer_scheme_when_leaderboard_is_documented', async () => {
    // Arrange
    const path = LEADERBOARD;

    // Act
    const document = await openApi();

    // Assert
    expect(document.paths[path].get.security).toEqual([{ bearer: [] }]);
  });

  const LEVELS = '/games/{gameId}/levels';
  const LEVEL = '/games/{gameId}/levels/{number}';

  it.each([
    [LEVELS, 'get'],
    [LEVEL, 'get'],
  ] as const)('should_not_require_a_token_when_%s_%s_is_documented', async (path, method) => {
    // Arrange
    const operation = method;

    // Act
    const document = await openApi();

    // Assert
    expect(document.paths[path][operation].security).toBeUndefined();
  });

  it('should_describe_the_index_body_when_root_is_documented', async () => {
    // Arrange
    const expected = ['docs', 'health', 'name'];

    // Act
    const document = await openApi();

    // Assert
    const schema = document.paths['/'].get.responses['200'].content?.['application/json'].schema;
    expect(schema).toEqual({ $ref: '#/components/schemas/ApiIndexDto' });
    expect(document.components.schemas.ApiIndexDto.required?.toSorted()).toEqual(expected);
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

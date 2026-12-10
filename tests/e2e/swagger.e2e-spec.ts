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

  const PROGRESS = '/games/{gameId}/progress';
  const schemaOf = (document: OpenApiDocument, ref: string) =>
    document.components.schemas[ref.split('/').pop()!];

  it('should_declare_a_bearer_jwt_scheme_when_document_is_requested', async () => {
    // Arrange
    const expected = { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' };

    // Act
    const document = await openApi();

    // Assert
    expect(document.components.securitySchemes?.bearer).toMatchObject(expected);
  });

  it.each(['get', 'put'] as const)(
    'should_require_the_bearer_scheme_when_progress_%s_is_documented',
    async (method) => {
      // Arrange
      const operation = method;

      // Act
      const document = await openApi();

      // Assert
      expect(document.paths[PROGRESS][operation].security).toEqual([{ bearer: [] }]);
    },
  );

  it.each([
    ['get', ['200', '401', '404']],
    ['put', ['200', '400', '401', '404']],
  ] as const)(
    'should_document_progress_%s_responses_when_document_is_requested',
    async (method, codes) => {
      // Arrange
      const operation = method;

      // Act
      const document = await openApi();

      // Assert
      expect(Object.keys(document.paths[PROGRESS][operation].responses).sort()).toEqual(codes);
    },
  );

  it('should_document_progress_body_and_level_record_rules_when_document_is_requested', async () => {
    // Arrange
    const operation = 'put';

    // Act
    const document = await openApi();

    // Assert
    const body = document.paths[PROGRESS][operation].requestBody.content['application/json'];
    const progress = schemaOf(document, body.schema.$ref);
    const record = schemaOf(document, progress.properties.records.items!.$ref);
    expect(progress.required?.sort()).toEqual(['highScore', 'records']);
    expect(record.required?.sort()).toEqual(['bestScore', 'completed', 'number', 'stars']);
    expect(record.properties.stars).toMatchObject({ minimum: 0, maximum: 3 });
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

  it('should_document_leaderboard_responses_when_document_is_requested', async () => {
    // Arrange
    const path = LEADERBOARD;

    // Act
    const document = await openApi();

    // Assert
    expect(Object.keys(document.paths[path].get.responses).sort()).toEqual([
      '200',
      '400',
      '401',
      '404',
    ]);
  });

  it('should_document_optional_level_and_limit_query_parameters_when_document_is_requested', async () => {
    // Arrange
    const path = LEADERBOARD;

    // Act
    const document = await openApi();

    // Assert
    const query = document.paths[path].get.parameters?.filter((p) => p.in === 'query') ?? [];
    const byName = Object.fromEntries(query.map((p) => [p.name, p]));
    expect(Object.keys(byName).sort()).toEqual(['level', 'limit']);
    expect(byName.level).toMatchObject({ required: false, schema: { minimum: 1 } });
    expect(byName.limit).toMatchObject({
      required: false,
      schema: { minimum: 1, maximum: 100, default: 10 },
    });
  });

  it('should_document_the_leaderboard_as_a_list_of_ranked_entries_when_document_is_requested', async () => {
    // Arrange
    const path = LEADERBOARD;

    // Act
    const document = await openApi();

    // Assert
    const ok = document.paths[path].get.responses['200'].content!['application/json'];
    const entry = schemaOf(document, ok.schema.items!.$ref);
    expect(entry.required?.sort()).toEqual(['rank', 'score', 'username']);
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

  it('should_require_the_bearer_scheme_when_level_put_is_documented', async () => {
    // Arrange
    const path = LEVEL;

    // Act
    const document = await openApi();

    // Assert
    expect(document.paths[path].put.security).toEqual([{ bearer: [] }]);
  });

  it.each([
    [LEVELS, 'get', ['200', '404']],
    [LEVEL, 'get', ['200', '400', '404']],
    [LEVEL, 'put', ['200', '201', '400', '401', '403', '404']],
  ] as const)(
    'should_document_the_responses_of_%s_%s_when_document_is_requested',
    async (path, method, codes) => {
      // Arrange
      const operation = method;

      // Act
      const document = await openApi();

      // Assert
      expect(Object.keys(document.paths[path][operation].responses).sort()).toEqual(codes);
    },
  );

  it('should_document_the_level_body_with_difficulty_values_and_data_when_document_is_requested', async () => {
    // Arrange
    const path = LEVEL;

    // Act
    const document = await openApi();

    // Assert
    const body = document.paths[path].put.requestBody.content['application/json'];
    const level = schemaOf(document, body.schema.$ref);
    expect(level.required?.sort()).toEqual(['data', 'difficulty']);
    expect(level.properties.difficulty).toMatchObject({ enum: ['easy', 'medium', 'hard'] });
    expect(level.properties.data).toMatchObject({ type: 'object' });
  });

  it('should_document_the_level_number_as_an_integer_from_1_when_document_is_requested', async () => {
    // Arrange
    const path = LEVEL;

    // Act
    const document = await openApi();

    // Assert
    const number = document.paths[path].get.parameters?.find((p) => p.name === 'number');
    expect(number).toMatchObject({ in: 'path', required: true, schema: { minimum: 1 } });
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

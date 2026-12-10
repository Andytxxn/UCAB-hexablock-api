import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { REGISTER_USER } from '../../src/presentation/http/auth/auth.tokens';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

// Booting Nest, hashing with real argon2 and migrating PGlite add up to a few seconds per test.
jest.setTimeout(30_000);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const validRegistration = { username: 'Hexa', email: 'hexa@example.com', password: 'secret123' };

describe('Auth endpoints (e2e)', () => {
  let database: TestDatabase;
  let app: INestApplication<App>;

  beforeEach(async () => {
    database = await createTestDatabase();
    app = await startTestApp(database);
  });

  afterEach(async () => {
    await app.close();
    await database.close();
  });

  const register = (body: object) => request(app.getHttpServer()).post('/auth/register').send(body);
  const login = (body: object) => request(app.getHttpServer()).post('/auth/login').send(body);

  describe('POST /auth/register', () => {
    it('should_respond_201_with_user_id_username_and_token_when_data_is_valid', async () => {
      // Arrange
      const body = validRegistration;

      // Act
      const response = await register(body);

      // Assert
      expect(response.status).toBe(201);
      expect(Object.keys(response.body as object).sort()).toEqual(['token', 'userId', 'username']);
      expect(response.body).toMatchObject({
        username: 'Hexa',
        userId: expect.stringMatching(UUID),
      });
    });

    it('should_respond_409_email_taken_when_email_is_registered_with_different_case', async () => {
      // Arrange
      await register(validRegistration);

      // Act
      const response = await register({
        username: 'Other',
        email: 'HEXA@example.com',
        password: 'secret123',
      });

      // Assert
      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: { code: 'EMAIL_TAKEN', message: expect.any(String) },
      });
    });

    it('should_respond_409_username_taken_when_username_is_taken_with_different_case', async () => {
      // Arrange
      await register(validRegistration);

      // Act
      const response = await register({
        username: 'hEXA',
        email: 'other@example.com',
        password: 'secret123',
      });

      // Assert
      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: { code: 'USERNAME_TAKEN', message: expect.any(String) },
      });
    });

    it.each([
      ['username is missing', { email: 'hexa@example.com', password: 'secret123' }],
      ['username is not a string', { ...validRegistration, username: 42 }],
      ['password is too short', { ...validRegistration, password: 'short' }],
    ])('should_respond_400_validation_error_when_%s', async (_condition, invalidBody) => {
      // Arrange
      const body = invalidBody as object;

      // Act
      const response = await register(body);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: { code: 'VALIDATION_ERROR', message: expect.any(String) },
      });
    });

    it('should_respond_400_validation_error_when_body_is_not_valid_json', async () => {
      // Arrange
      const malformed = '{"username": "Hexa",';

      // Act
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .set('Content-Type', 'application/json')
        .send(malformed);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: { code: 'VALIDATION_ERROR', message: expect.any(String) },
      });
    });
  });

  describe('POST /auth/login', () => {
    it('should_respond_200_with_the_registered_user_when_credentials_are_valid', async () => {
      // Arrange
      const registered = (await register(validRegistration)).body as { userId: string };

      // Act
      const response = await login({ email: 'HEXA@example.com', password: 'secret123' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        userId: registered.userId,
        username: 'Hexa',
        token: expect.any(String),
      });
    });

    it.each([
      ['password is wrong', { email: 'hexa@example.com', password: 'wrong-password' }],
      ['email is not registered', { email: 'nobody@example.com', password: 'secret123' }],
    ])('should_respond_401_invalid_credentials_when_%s', async (_condition, body) => {
      // Arrange
      await register(validRegistration);

      // Act
      const response = await login(body);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        error: { code: 'INVALID_CREDENTIALS', message: expect.any(String) },
      });
    });

    it.each([
      ['email is missing', { password: 'secret123' }],
      ['password is not a string', { email: 'hexa@example.com', password: 12345678 }],
    ])('should_respond_400_validation_error_when_%s', async (_condition, invalidBody) => {
      // Arrange
      const body = invalidBody as object;

      // Act
      const response = await login(body);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: { code: 'VALIDATION_ERROR', message: expect.any(String) },
      });
    });
  });

  describe('unexpected failures', () => {
    it('should_respond_500_internal_error_without_details_when_a_use_case_fails_unexpectedly', async () => {
      // Arrange
      await app.close();
      const failingRegisterUser = {
        execute: () => Promise.reject(new Error('connection refused')),
      };
      app = await startTestApp(database, new Map([[REGISTER_USER, failingRegisterUser]]));

      // Act
      const response = await register(validRegistration);

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
      });
    });
  });
});

import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { ChangeUserRoleUseCase } from '../../src/application/use-cases/change-user-role.use-case';
import { DrizzleUserRepository } from '../../src/infrastructure/persistence/drizzle-user.repository';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

// Booting Nest, hashing with real argon2 and migrating PGlite add up to a few seconds per test.
jest.setTimeout(60_000);

const errorBody = (code: string) => ({ error: { code, message: expect.any(String) } });

const fitLevel = (
  difficulty = 'easy',
  data: unknown = { figure: [{ q: 0, r: 0 }], pieces: [] },
) => ({
  difficulty,
  data,
});

describe('Level endpoints (e2e)', () => {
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

  const http = () => request(app.getHttpServer());

  const register = async (username: string): Promise<string> => {
    const response = await http()
      .post('/auth/register')
      .send({ username, email: `${username}@example.com`, password: 'secret123' });
    return (response.body as { token: string }).token;
  };

  /**
   * Registers a user, makes it an admin the way `npm run user:set-role` does and logs in again: the
   * role travels in the token.
   */
  const registerAdmin = async (username: string): Promise<string> => {
    await register(username);
    const email = `${username}@example.com`;
    const changeRole = new ChangeUserRoleUseCase(new DrizzleUserRepository(database.db));
    await changeRole.execute({ email, role: 'admin' });
    const response = await http().post('/auth/login').send({ email, password: 'secret123' });
    return (response.body as { token: string }).token;
  };

  const put = (token: string, gameId: string, number: number | string, body: unknown) =>
    http()
      .put(`/games/${gameId}/levels/${number}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body as object);

  describe('PUT /games/{gameId}/levels/{number}', () => {
    it('should_return_201_with_the_level_and_derived_id_when_an_admin_creates_it', async () => {
      // Arrange
      const admin = await registerAdmin('ada');

      // Act
      const response = await put(admin, 'hexa-fit', 1, fitLevel('medium'));

      // Assert
      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: 'hexa-fit-1',
        gameId: 'hexa-fit',
        number: 1,
        difficulty: 'medium',
        data: { figure: [{ q: 0, r: 0 }], pieces: [] },
      });
    });

    it('should_return_200_with_the_new_values_when_an_admin_replaces_a_level', async () => {
      // Arrange
      const admin = await registerAdmin('ada');
      await put(admin, 'hexa-sort', 2, { difficulty: 'easy', data: { goals: 1 } });

      // Act
      const response = await put(admin, 'hexa-sort', 2, { difficulty: 'hard', data: { goals: 6 } });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: 'hexa-sort-2',
        difficulty: 'hard',
        data: { goals: 6 },
      });
    });

    it('should_ignore_id_game_and_number_sent_in_the_body_when_saving', async () => {
      // Arrange
      const admin = await registerAdmin('ada');
      const body = { ...fitLevel(), id: 'custom', gameId: 'hexa-sort', number: 9 };

      // Act
      const response = await put(admin, 'hexa-fit', 3, body);

      // Assert
      expect(response.body).toMatchObject({ id: 'hexa-fit-3', gameId: 'hexa-fit', number: 3 });
    });

    it('should_return_401_when_no_token_is_sent', async () => {
      // Arrange
      const body = fitLevel();

      // Act
      const response = await http().put('/games/hexa-fit/levels/1').send(body);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual(errorBody('UNAUTHORIZED'));
    });

    it('should_return_403_and_store_nothing_when_the_caller_is_a_player', async () => {
      // Arrange
      const player = await register('ana');

      // Act
      const response = await put(player, 'hexa-fit', 1, fitLevel());

      // Assert
      expect(response.status).toBe(403);
      expect(response.body).toEqual(errorBody('FORBIDDEN'));
      expect((await http().get('/games/hexa-fit/levels')).body).toEqual([]);
    });

    it.each([
      ['difficulty is unknown', 1, { difficulty: 'extreme', data: {} }],
      ['data is missing', 1, { difficulty: 'easy' }],
      ['data is an array', 1, { difficulty: 'easy', data: [1, 2] }],
      ['data is null', 1, { difficulty: 'easy', data: null }],
      ['number is 0', 0, fitLevel()],
      ['number is not an integer', '1.5', fitLevel()],
      ['number is not numeric', 'first', fitLevel()],
      ['number is beyond the stored range', 2_147_483_648, fitLevel()],
    ])('should_return_400_when_%s', async (_condition, number, body) => {
      // Arrange
      const admin = await registerAdmin('ada');

      // Act
      const response = await put(admin, 'hexa-fit', number, body);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual(errorBody('VALIDATION_ERROR'));
    });

    it.each([
      ['game is endless', 'hexa-lines'],
      ['game is unknown', 'hexa-tetris'],
    ])('should_return_404_game_not_found_when_%s', async (_condition, gameId) => {
      // Arrange
      const admin = await registerAdmin('ada');

      // Act
      const response = await put(admin, gameId, 1, fitLevel());

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual(errorBody('GAME_NOT_FOUND'));
    });
  });

  describe('GET /games/{gameId}/levels', () => {
    it('should_return_only_the_levels_of_the_game_sorted_by_number_without_a_token', async () => {
      // Arrange
      const admin = await registerAdmin('ada');
      await put(admin, 'hexa-fit', 2, fitLevel('hard'));
      await put(admin, 'hexa-sort', 1, { difficulty: 'easy', data: { goals: 2 } });
      await put(admin, 'hexa-fit', 1, fitLevel('easy'));

      // Act
      const response = await http().get('/games/hexa-fit/levels');

      // Assert
      expect(response.status).toBe(200);
      expect((response.body as { id: string }[]).map((level) => level.id)).toEqual([
        'hexa-fit-1',
        'hexa-fit-2',
      ]);
    });

    it.each([
      ['game is endless', 'hexa-merge'],
      ['game is unknown', 'hexa-tetris'],
    ])('should_return_404_game_not_found_when_%s', async (_condition, gameId) => {
      // Arrange
      const path = `/games/${gameId}/levels`;

      // Act
      const response = await http().get(path);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual(errorBody('GAME_NOT_FOUND'));
    });
  });

  describe('GET /games/{gameId}/levels/{number}', () => {
    it('should_return_the_level_exactly_as_saved_when_it_exists', async () => {
      // Arrange
      const admin = await registerAdmin('ada');
      const data = { board: { radius: 2 }, goals: 4, colors: ['red', 'blue'] };
      await put(admin, 'hexa-sort', 3, { difficulty: 'medium', data });

      // Act
      const response = await http().get('/games/hexa-sort/levels/3');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        id: 'hexa-sort-3',
        gameId: 'hexa-sort',
        number: 3,
        difficulty: 'medium',
        data,
      });
    });

    it('should_return_404_level_not_found_when_the_game_has_no_level_with_that_number', async () => {
      // Arrange
      const path = '/games/hexa-fit/levels/7';

      // Act
      const response = await http().get(path);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual(errorBody('LEVEL_NOT_FOUND'));
    });

    it('should_return_404_game_not_found_when_the_game_is_endless', async () => {
      // Arrange
      const path = '/games/hexa-lines/levels/1';

      // Act
      const response = await http().get(path);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual(errorBody('GAME_NOT_FOUND'));
    });

    it('should_return_400_when_the_number_is_not_a_positive_integer', async () => {
      // Arrange
      const path = '/games/hexa-fit/levels/0';

      // Act
      const response = await http().get(path);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual(errorBody('VALIDATION_ERROR'));
    });
  });
});

import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { REGISTERED_GAMES } from '../../src/main/games';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

// Booting Nest, hashing with real argon2 and migrating PGlite add up to a few seconds per test.
jest.setTimeout(30_000);

interface Player {
  userId: string;
  token: string;
}

const deviceProgress = {
  highScore: 800,
  records: [
    { number: 2, stars: 2, bestScore: 400, completed: false },
    { number: 1, stars: 1, bestScore: 900, completed: true },
  ],
};

const emptyProgress = (gameId: string) => ({ gameId, highScore: 0, records: [] });

const errorBody = (code: string) => ({ error: { code, message: expect.any(String) } });

describe('Progress endpoints (e2e)', () => {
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

  const registerPlayer = async (username = 'ana'): Promise<Player> => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username, email: `${username}@example.com`, password: 'secret123' });
    return response.body as Player;
  };

  const getProgress = (gameId: string, token?: string) => {
    const call = request(app.getHttpServer()).get(`/games/${gameId}/progress`);
    return token === undefined ? call : call.set('Authorization', `Bearer ${token}`);
  };

  const putProgress = (gameId: string, body: unknown, token?: string) => {
    const call = request(app.getHttpServer()).put(`/games/${gameId}/progress`);
    const authorized = token === undefined ? call : call.set('Authorization', `Bearer ${token}`);
    return authorized.send(body as object);
  };

  describe('GET /games/:gameId/progress', () => {
    it('should_respond_200_with_empty_progress_when_player_has_never_synced', async () => {
      // Arrange
      const { token } = await registerPlayer();

      // Act
      const response = await getProgress('hexa-lines', token);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual(emptyProgress('hexa-lines'));
    });

    it.each(REGISTERED_GAMES.map((game) => game.id))(
      'should_respond_200_with_saved_progress_when_%s_progress_was_synced',
      async (gameId) => {
        // Arrange
        const { token } = await registerPlayer();
        await putProgress(gameId, deviceProgress, token);

        // Act
        const response = await getProgress(gameId, token);

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          gameId,
          highScore: 800,
          records: [
            { number: 1, stars: 1, bestScore: 900, completed: true },
            { number: 2, stars: 2, bestScore: 400, completed: false },
          ],
        });
      },
    );

    it('should_respond_with_empty_progress_when_only_another_game_was_synced', async () => {
      // Arrange
      const { token } = await registerPlayer();
      await putProgress('hexa-fit', deviceProgress, token);

      // Act
      const response = await getProgress('hexa-sort', token);

      // Assert
      expect(response.body).toEqual(emptyProgress('hexa-sort'));
    });

    it('should_respond_with_empty_progress_when_only_another_player_synced', async () => {
      // Arrange
      const ana = await registerPlayer('ana');
      const bruno = await registerPlayer('bruno');
      await putProgress('hexa-fit', deviceProgress, ana.token);

      // Act
      const response = await getProgress('hexa-fit', bruno.token);

      // Assert
      expect(response.body).toEqual(emptyProgress('hexa-fit'));
    });

    it.each(['hexa-tetris', 'Hexa_Fit'])(
      'should_respond_404_game_not_found_when_game_is_not_registered (%p)',
      async (gameId) => {
        // Arrange
        const { token } = await registerPlayer();

        // Act
        const response = await getProgress(gameId, token);

        // Assert
        expect(response.status).toBe(404);
        expect(response.body).toEqual(errorBody('GAME_NOT_FOUND'));
      },
    );
  });

  describe('PUT /games/:gameId/progress', () => {
    it('should_respond_200_with_merge_of_stored_and_device_progress_when_progress_exists', async () => {
      // Arrange
      const { token } = await registerPlayer();
      await putProgress(
        'hexa-fit',
        {
          highScore: 1200,
          records: [
            { number: 1, stars: 3, bestScore: 500, completed: false },
            { number: 3, stars: 0, bestScore: 50, completed: false },
          ],
        },
        token,
      );

      // Act
      const response = await putProgress('hexa-fit', deviceProgress, token);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        gameId: 'hexa-fit',
        highScore: 1200,
        records: [
          { number: 1, stars: 3, bestScore: 900, completed: true },
          { number: 2, stars: 2, bestScore: 400, completed: false },
          { number: 3, stars: 0, bestScore: 50, completed: false },
        ],
      });
    });

    it('should_store_progress_for_the_token_owner_when_body_names_another_user', async () => {
      // Arrange
      const ana = await registerPlayer('ana');
      const bruno = await registerPlayer('bruno');

      // Act
      await putProgress('hexa-fit', { ...deviceProgress, userId: bruno.userId }, ana.token);

      // Assert
      const [anaProgress, brunoProgress] = await Promise.all([
        getProgress('hexa-fit', ana.token),
        getProgress('hexa-fit', bruno.token),
      ]);
      expect([anaProgress.body.highScore, brunoProgress.body.highScore]).toEqual([800, 0]);
    });

    const record = { number: 1, stars: 1, bestScore: 10, completed: true };
    it.each([
      ['body game id names another game', { ...deviceProgress, gameId: 'hexa-lines' }],
      ['high score is a string', { highScore: '100', records: [] }],
      ['high score does not fit in a 32-bit integer', { highScore: 2 ** 31, records: [] }],
      [
        'there are more than 1000 records',
        {
          highScore: 0,
          records: Array.from({ length: 1001 }, (_, i) => ({ ...record, number: i + 1 })),
        },
      ],
    ])(
      'should_respond_400_validation_error_and_store_nothing_when_%s',
      async (_condition, body) => {
        // Arrange
        const { token } = await registerPlayer();

        // Act
        const response = await putProgress('hexa-fit', body, token);

        // Assert
        expect(response.status).toBe(400);
        expect(response.body).toEqual(errorBody('VALIDATION_ERROR'));
        expect((await getProgress('hexa-fit', token)).body).toEqual(emptyProgress('hexa-fit'));
      },
    );
  });

  describe('authentication', () => {
    const expiredTokenFor = (player: Player) =>
      new JwtService({ secret: process.env.JWT_SECRET }).signAsync({
        userId: player.userId,
        username: 'ana',
        role: 'player',
        exp: Math.floor(Date.now() / 1000) - 60,
      });

    const forgedTokenFor = (player: Player) =>
      new JwtService({ secret: 'not-the-server-secret-but-long-enough' }).signAsync({
        userId: player.userId,
        username: 'ana',
        role: 'player',
      });

    const send = (method: 'GET' | 'PUT', gameId: string, authorization?: string) => {
      const server = request(app.getHttpServer());
      const call =
        method === 'GET'
          ? server.get(`/games/${gameId}/progress`)
          : server.put(`/games/${gameId}/progress`).send(deviceProgress);
      return authorization === undefined ? call : call.set('Authorization', authorization);
    };

    it.each(['GET', 'PUT'] as const)(
      'should_respond_401_unauthorized_when_%s_has_no_authorization_header',
      async (method) => {
        // Arrange
        await registerPlayer();

        // Act
        const response = await send(method, 'hexa-fit');

        // Assert
        expect(response.status).toBe(401);
        expect(response.body).toEqual(errorBody('UNAUTHORIZED'));
      },
    );

    it.each([
      [
        'token is signed with another secret',
        async (p: Player) => `Bearer ${await forgedTokenFor(p)}`,
      ],
      ['token has expired', async (p: Player) => `Bearer ${await expiredTokenFor(p)}`],
    ])('should_respond_401_unauthorized_when_%s', async (_condition, authorizationFor) => {
      // Arrange
      const authorization = await authorizationFor(await registerPlayer());

      // Act
      const responses = await Promise.all([
        send('GET', 'hexa-fit', authorization),
        send('PUT', 'hexa-fit', authorization),
      ]);

      // Assert
      expect(responses.map((r) => [r.status, r.body])).toEqual([
        [401, errorBody('UNAUTHORIZED')],
        [401, errorBody('UNAUTHORIZED')],
      ]);
    });

    it('should_respond_401_before_checking_the_game_when_token_is_missing', async () => {
      // Arrange
      const unknownGame = 'hexa-tetris';

      // Act
      const response = await send('GET', unknownGame);

      // Assert
      expect(response.status).toBe(401);
    });
  });
});

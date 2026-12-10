import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { REGISTERED_GAMES } from '../../src/main/games';
import { LEADERBOARD_CACHE_TTL_MS } from '../../src/main/leaderboard.module';
import { CLOCK } from '../../src/main/tokens';
import { ManualClock } from '../support/doubles/manual-clock';
import { startTestApp } from '../support/test-app';
import { createTestDatabase, TestDatabase } from '../support/doubles/test-database';

// Booting Nest, hashing with real argon2 and migrating PGlite add up to a few seconds per test.
jest.setTimeout(60_000);

interface Player {
  token: string;
}

interface Score {
  highScore: number;
  bestScores?: number[];
}

const errorBody = (code: string) => ({ error: { code, message: expect.any(String) } });

// Every test boots its own app, so the leaderboard cache never carries a result between tests.
describe('Leaderboard endpoint (e2e)', () => {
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

  const register = async (username: string): Promise<Player> => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username, email: `${username.toLowerCase()}@example.com`, password: 'secret123' });
    return response.body as Player;
  };

  /** Registers a player and syncs its progress in one game. */
  const play = async (username: string, gameId: string, score: Score): Promise<Player> => {
    const player = await register(username);
    await request(app.getHttpServer())
      .put(`/games/${gameId}/progress`)
      .set('Authorization', `Bearer ${player.token}`)
      .send({
        highScore: score.highScore,
        records: (score.bestScores ?? []).map((bestScore, i) => ({
          number: i + 1,
          stars: 1,
          bestScore,
          completed: true,
        })),
      })
      .expect(200);
    return player;
  };

  const leaderboard = (gameId: string, token?: string, query = '') => {
    const call = request(app.getHttpServer()).get(`/games/${gameId}/leaderboard${query}`);
    return token === undefined ? call : call.set('Authorization', `Bearer ${token}`);
  };

  describe('GET /games/:gameId/leaderboard', () => {
    it.each(REGISTERED_GAMES.map((game) => [game.id, game.hasLevels] as const))(
      'should_rank_the_players_of_%s_by_its_game_score_when_progress_was_synced',
      async (gameId, hasLevels) => {
        // Arrange
        const ana = await play('ana', gameId, {
          highScore: 800,
          bestScores: hasLevels ? [300, 400] : [],
        });
        await play('bob', gameId, { highScore: 500, bestScores: hasLevels ? [900] : [] });

        // Act
        const response = await leaderboard(gameId, ana.token);

        // Assert
        const expected = hasLevels
          ? [
              { rank: 1, username: 'bob', score: 900 },
              { rank: 2, username: 'ana', score: 700 },
            ]
          : [
              { rank: 1, username: 'ana', score: 800 },
              { rank: 2, username: 'bob', score: 500 },
            ];
        expect(response.status).toBe(200);
        expect(response.body).toEqual(expected);
      },
    );

    it.each(REGISTERED_GAMES.filter((game) => game.hasLevels).map((game) => game.id))(
      'should_rank_the_players_of_one_level_of_%s_when_level_is_given',
      async (gameId) => {
        // Arrange
        const ana = await play('ana', gameId, { highScore: 0, bestScores: [300, 400] });
        await play('bob', gameId, { highScore: 0, bestScores: [100, 900] });

        // Act
        const response = await leaderboard(gameId, ana.token, '?level=2');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual([
          { rank: 1, username: 'bob', score: 900 },
          { rank: 2, username: 'ana', score: 400 },
        ]);
      },
    );

    it('should_list_only_players_of_the_requested_game_when_others_have_scores_elsewhere', async () => {
      // Arrange
      const ana = await play('ana', 'hexa-lines', { highScore: 800 });
      await play('bob', 'hexa-merge', { highScore: 900 });

      // Act
      const response = await leaderboard('hexa-merge', ana.token);

      // Assert
      expect(response.body).toEqual([{ rank: 1, username: 'bob', score: 900 }]);
    });

    it('should_leave_out_players_with_zero_or_no_progress_when_game_is_ranked', async () => {
      // Arrange
      const ana = await play('ana', 'hexa-lines', { highScore: 300 });
      await play('bob', 'hexa-lines', { highScore: 0 });
      await register('eve');

      // Act
      const response = await leaderboard('hexa-lines', ana.token);

      // Assert
      expect(response.body).toEqual([{ rank: 1, username: 'ana', score: 300 }]);
    });

    it('should_share_the_rank_and_order_by_username_when_scores_tie', async () => {
      // Arrange
      const zoe = await play('zoe', 'hexa-lines', { highScore: 500 });
      await play('Bob', 'hexa-lines', { highScore: 500 });
      await play('ana', 'hexa-lines', { highScore: 100 });

      // Act
      const response = await leaderboard('hexa-lines', zoe.token);

      // Assert
      expect(response.body).toEqual([
        { rank: 1, username: 'Bob', score: 500 },
        { rank: 1, username: 'zoe', score: 500 },
        { rank: 3, username: 'ana', score: 100 },
      ]);
    });

    it('should_return_the_best_ten_when_limit_is_omitted', async () => {
      // Arrange
      const players = await Promise.all(
        Array.from({ length: 11 }, (_, i) =>
          play(`player${i + 1}`, 'hexa-lines', { highScore: (i + 1) * 10 }),
        ),
      );

      // Act
      const response = await leaderboard('hexa-lines', players[0].token);

      // Assert
      expect(response.body).toHaveLength(10);
      expect(response.body[9]).toEqual({ rank: 10, username: 'player2', score: 20 });
    });

    it('should_return_at_most_limit_entries_when_limit_is_given', async () => {
      // Arrange
      const ana = await play('ana', 'hexa-lines', { highScore: 300 });
      await play('bob', 'hexa-lines', { highScore: 900 });

      // Act
      const response = await leaderboard('hexa-lines', ana.token, '?limit=1');

      // Assert
      expect(response.body).toEqual([{ rank: 1, username: 'bob', score: 900 }]);
    });

    it('should_respond_200_with_an_empty_list_when_the_level_has_no_scores', async () => {
      // Arrange
      const ana = await play('ana', 'hexa-fit', { highScore: 0, bestScores: [300] });

      // Act
      const response = await leaderboard('hexa-fit', ana.token, '?level=999');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it.each(REGISTERED_GAMES.filter((game) => !game.hasLevels).map((game) => game.id))(
      'should_respond_400_when_a_level_is_given_for_%s',
      async (gameId) => {
        // Arrange
        const ana = await register('ana');

        // Act
        const response = await leaderboard(gameId, ana.token, '?level=1');

        // Assert
        expect(response.status).toBe(400);
        expect(response.body).toEqual(errorBody('VALIDATION_ERROR'));
      },
    );

    it.each([
      ['limit is 0', '?limit=0'],
      ['limit is above 100', '?limit=101'],
      ['limit is not a number', '?limit=ten'],
      ['level is 0', '?level=0'],
      ['level is not an integer', '?level=1.5'],
      ['level does not fit in storage', '?level=99999999999'],
    ])('should_respond_400_when_%s', async (_condition, query) => {
      // Arrange
      const ana = await register('ana');

      // Act
      const response = await leaderboard('hexa-fit', ana.token, query);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual(errorBody('VALIDATION_ERROR'));
    });

    it('should_keep_serving_the_cached_ranking_when_a_new_score_is_synced_within_the_ttl', async () => {
      // Arrange
      const ana = await play('ana', 'hexa-lines', { highScore: 300 });
      await leaderboard('hexa-lines', ana.token);
      await play('bob', 'hexa-lines', { highScore: 900 });

      // Act
      const response = await leaderboard('hexa-lines', ana.token);

      // Assert
      expect(response.body).toEqual([{ rank: 1, username: 'ana', score: 300 }]);
    });

    it('should_show_the_new_score_when_the_cache_ttl_has_elapsed', async () => {
      // Arrange
      const clock = new ManualClock();
      await app.close();
      app = await startTestApp(database, new Map([[CLOCK, clock]]));
      const ana = await play('ana', 'hexa-lines', { highScore: 300 });
      await leaderboard('hexa-lines', ana.token);
      await play('bob', 'hexa-lines', { highScore: 900 });
      clock.advance(LEADERBOARD_CACHE_TTL_MS);

      // Act
      const response = await leaderboard('hexa-lines', ana.token);

      // Assert
      expect(response.body).toEqual([
        { rank: 1, username: 'bob', score: 900 },
        { rank: 2, username: 'ana', score: 300 },
      ]);
    });

    it('should_respond_404_when_the_game_is_unknown', async () => {
      // Arrange
      const ana = await register('ana');

      // Act
      const response = await leaderboard('hexa-tetris', ana.token);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body).toEqual(errorBody('GAME_NOT_FOUND'));
    });

    it.each([
      ['no token is sent', undefined],
      ['the token is not valid', 'forged-token'],
    ])('should_respond_401_when_%s', async (_condition, token) => {
      // Arrange
      const gameId = 'hexa-lines';

      // Act
      const response = await leaderboard(gameId, token);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual(errorBody('UNAUTHORIZED'));
    });
  });
});

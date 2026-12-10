import { GetProgressUseCase } from '../../../src/application/use-cases/get-progress.use-case';
import { SyncProgressUseCase } from '../../../src/application/use-cases/sync-progress.use-case';
import { toGameId } from '../../../src/domain/progress/game-id';
import { PlayerProgress } from '../../../src/domain/progress/player-progress';
import {
  GameNotFoundError,
  InvalidProgressError,
} from '../../../src/domain/progress/progress-errors';
import { FakeGameCatalog } from '../doubles/fake-game-catalog';
import { InMemoryProgressRepository } from '../doubles/in-memory-progress.repository';
import { ProgressData, ProgressMother } from '../mothers/progress-mother';
import { progressView } from '../views';

const PLAYER = { userId: 'the-player', role: 'player' } as const;
const ANOTHER_PLAYER = 'another-player';

/**
 * Testing API of a player's progress on the backend (API-02, API-03): reading it and syncing what a device
 * sends, over an in-memory repository. The registered games are Hexa Lines and Hexa Fit. A progress is
 * written as the body of the API: `{ highScore, records: [{ number, stars, bestScore, completed }] }`.
 */
export class ProgressSyncTestAPI {
  private readonly games = new FakeGameCatalog();
  private readonly repository = new InMemoryProgressRepository();
  private readonly stored: (() => Promise<unknown>)[] = [];
  private answer?: PlayerProgress;
  private error?: unknown;

  givenThePlayerHasStored(game: string, data: ProgressData): this {
    return this.storing(PLAYER.userId, game, data);
  }

  givenAnotherPlayerHasStored(game: string, data: ProgressData): this {
    return this.storing(ANOTHER_PLAYER, game, data);
  }

  async whenThePlayerAsksForTheProgressOf(game: string): Promise<this> {
    return this.attempt(() =>
      new GetProgressUseCase(this.games, this.repository).execute({
        actor: PLAYER,
        input: { gameId: game },
      }),
    );
  }

  /** `namedAs` is the game id the body itself carries, when the device sends one. */
  async whenThePlayerSyncs(game: string, data: ProgressData, namedAs?: string): Promise<this> {
    return this.attempt(() =>
      new SyncProgressUseCase(this.games, this.repository).execute({
        actor: PLAYER,
        input: { gameId: game, progress: { gameId: namedAs, ...data } },
      }),
    );
  }

  /** What the caller gets back. */
  thenTheAnswerIs(game: string, data: ProgressData): this {
    expect(this.error).toBeUndefined();
    expect(this.answer && progressView(this.answer)).toEqual({ gameId: game, ...data });
    return this;
  }

  async thenTheProgressStoredIs(game: string, data: ProgressData): Promise<this> {
    const stored = await this.repository.load(PLAYER.userId, toGameId(game));
    expect(progressView(stored)).toEqual({ gameId: game, ...data });
    return this;
  }

  thenTheGameIsNotFound(): this {
    expect(this.error).toBeInstanceOf(GameNotFoundError);
    return this;
  }

  thenTheProgressIsRefused(): this {
    expect(this.error).toBeInstanceOf(InvalidProgressError);
    return this;
  }

  /** No progress of any player in any game. */
  thenNothingIsStored(): this {
    expect(this.repository.count()).toBe(0);
    return this;
  }

  private storing(userId: string, game: string, data: ProgressData): this {
    const progress = ProgressMother.of(game, data);
    this.stored.push(() => this.repository.update(userId, progress.gameId, () => progress));
    return this;
  }

  /** Stores what the test gave, runs the use case and keeps its answer or its error. */
  private async attempt(useCase: () => Promise<PlayerProgress>): Promise<this> {
    for (const store of this.stored) await store();
    try {
      this.answer = await useCase();
    } catch (error) {
      this.error = error;
    }
    return this;
  }
}

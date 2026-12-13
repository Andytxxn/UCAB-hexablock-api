import { IProgressRepository } from '../../../src/application/ports/out/progress-repository.port';
import { GameId } from '../../../src/domain/progress/game-id';
import { PlayerProgress } from '../../../src/domain/progress/player-progress';

/** Single-threaded, so every update is already atomic. */
export class InMemoryProgressRepository implements IProgressRepository {
  private readonly stored = new Map<string, PlayerProgress>();

  load(userId: string, gameId: GameId): Promise<PlayerProgress> {
    return Promise.resolve(this.stored.get(key(userId, gameId)) ?? PlayerProgress.empty(gameId));
  }

  async update(
    userId: string,
    gameId: GameId,
    change: (stored: PlayerProgress) => PlayerProgress,
  ): Promise<PlayerProgress> {
    const next = change(await this.load(userId, gameId));
    this.stored.set(key(userId, gameId), next);
    return next;
  }

  /** Number of (user, game) pairs with stored progress. */
  count(): number {
    return this.stored.size;
  }
}

function key(userId: string, gameId: GameId): string {
  return `${userId}\u0000${gameId}`;
}

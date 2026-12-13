import { GameId } from '../../domain/progress/game-id';
import { LevelRecord } from '../../domain/progress/level-record';
import { PlayerProgress } from '../../domain/progress/player-progress';
import { InvalidProgressError } from '../../domain/progress/progress-errors';
import { ActorRequest } from '../ports/in/actor';
import {
  IncomingProgress,
  ISyncProgressUseCase,
  SyncProgressInput,
} from '../ports/in/progress.port';
import { IGameCatalog } from '../ports/out/game-catalog.port';
import { IProgressRepository } from '../ports/out/progress-repository.port';
import { registeredGame } from './registered-game';

/**
 * Joins the progress a device sends with the stored one and stores the result. The conflict rule is
 * `PlayerProgress.merge`; the repository makes the read-merge-write atomic, so concurrent syncs of
 * the same game lose nothing. One use case for every variant.
 */
export class SyncProgressUseCase implements ISyncProgressUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly progress: IProgressRepository,
  ) {}

  async execute({ actor, input }: ActorRequest<SyncProgressInput>): Promise<PlayerProgress> {
    const { id: gameId } = await registeredGame(this.games, input.gameId);
    const incoming = toPlayerProgress(gameId, input.progress);
    return this.progress.update(actor.userId, gameId, (stored) => stored.merge(incoming));
  }
}

function toPlayerProgress(gameId: GameId, incoming: IncomingProgress): PlayerProgress {
  if (incoming.gameId !== undefined && incoming.gameId !== gameId) {
    throw new InvalidProgressError(
      `Progress of "${incoming.gameId}" cannot be synced as progress of "${gameId}"`,
    );
  }
  return PlayerProgress.create({
    gameId,
    highScore: incoming.highScore,
    records: incoming.records.map((record) => LevelRecord.create(record)),
  });
}

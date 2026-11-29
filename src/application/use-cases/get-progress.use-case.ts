import { PlayerProgress } from '../../domain/progress/player-progress';
import { ActorRequest } from '../ports/in/actor';
import { GetProgressInput, IGetProgressUseCase } from '../ports/in/progress.port';
import { IGameCatalog } from '../ports/out/game-catalog.port';
import { IProgressRepository } from '../ports/out/progress-repository.port';
import { registeredGame } from './registered-game';

/** The caller's stored progress in one game, or the empty one. One use case for every variant. */
export class GetProgressUseCase implements IGetProgressUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly progress: IProgressRepository,
  ) {}

  async execute({ actor, input }: ActorRequest<GetProgressInput>): Promise<PlayerProgress> {
    const { id: gameId } = await registeredGame(this.games, input.gameId);
    return this.progress.load(actor.userId, gameId);
  }
}

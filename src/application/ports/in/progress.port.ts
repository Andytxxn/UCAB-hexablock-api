import { LevelRecordProps } from '../../../domain/progress/level-record';
import { PlayerProgress } from '../../../domain/progress/player-progress';
import { ActorRequest } from './actor';
import { IUseCase } from './use-case';

export interface GetProgressInput {
  /** As received: the use case checks that it names a registered game. */
  readonly gameId: string;
}

/** The progress a device sends, with the same shape as the client's PlayerProgress. */
export interface IncomingProgress {
  /** Optional; when present it must name the same game as `SyncProgressInput.gameId`. */
  readonly gameId?: string;
  readonly highScore: number;
  readonly records: readonly LevelRecordProps[];
}

export interface SyncProgressInput {
  readonly gameId: string;
  readonly progress: IncomingProgress;
}

export type IGetProgressUseCase = IUseCase<ActorRequest<GetProgressInput>, PlayerProgress>;
export type ISyncProgressUseCase = IUseCase<ActorRequest<SyncProgressInput>, PlayerProgress>;

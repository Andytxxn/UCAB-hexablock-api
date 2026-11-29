import { LevelDefinition } from '../../../domain/levels/level-definition';
import { LevelSaveOutcome } from '../out/level-repository.port';
import { IUseCase } from './use-case';

export interface GetLevelsInput {
  /** As received: the use case checks that it names a registered level-based game. */
  readonly gameId: string;
}

export interface GetLevelInput {
  readonly gameId: string;
  readonly number: number;
}

/** A level as an admin sends it. The id is never sent: it is derived from gameId and number. */
export interface SaveLevelInput {
  readonly gameId: string;
  readonly number: number;
  readonly difficulty: string;
  readonly data: unknown;
}

export interface SaveLevelResult {
  readonly level: LevelDefinition;
  readonly outcome: LevelSaveOutcome;
}

export type IGetLevelsUseCase = IUseCase<GetLevelsInput, readonly LevelDefinition[]>;
export type IGetLevelUseCase = IUseCase<GetLevelInput, LevelDefinition>;
export type ISaveLevelUseCase = IUseCase<SaveLevelInput, SaveLevelResult>;

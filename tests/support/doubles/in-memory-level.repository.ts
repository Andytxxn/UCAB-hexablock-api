import {
  ILevelRepository,
  LevelSaveOutcome,
} from '../../../src/application/ports/out/level-repository.port';
import { LevelDefinition } from '../../../src/domain/levels/level-definition';
import { GameId } from '../../../src/domain/progress/game-id';

export class InMemoryLevelRepository implements ILevelRepository {
  private readonly levels = new Map<string, LevelDefinition>();

  findAll(gameId: GameId): Promise<readonly LevelDefinition[]> {
    const levels = [...this.levels.values()]
      .filter((level) => level.gameId === gameId)
      .sort((a, b) => a.number - b.number);
    return Promise.resolve(levels);
  }

  findByNumber(gameId: GameId, number: number): Promise<LevelDefinition | null> {
    return Promise.resolve(this.levels.get(`${gameId}#${number}`) ?? null);
  }

  save(level: LevelDefinition): Promise<LevelSaveOutcome> {
    const key = `${level.gameId}#${level.number}`;
    const outcome = this.levels.has(key) ? 'replaced' : 'created';
    this.levels.set(key, level);
    return Promise.resolve(outcome);
  }
}

import { LevelDefinition } from '../../domain/levels/level-definition';
import { ISaveLevelUseCase, SaveLevelInput, SaveLevelResult } from '../ports/in/levels.port';
import { IGameCatalog } from '../ports/out/game-catalog.port';
import { ILevelRepository } from '../ports/out/level-repository.port';
import { levelBasedGame } from './level-based-game';

/**
 * Creates a level of a level-based game, or replaces the one with the same number, so levels can be
 * added without an app update (API-04). Who may run it is decided by the aspects that wrap it.
 */
export class SaveLevelUseCase implements ISaveLevelUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly levels: ILevelRepository,
  ) {}

  async execute(input: SaveLevelInput): Promise<SaveLevelResult> {
    const { id: gameId } = await levelBasedGame(this.games, input.gameId);
    const level = LevelDefinition.create({
      gameId,
      number: input.number,
      difficulty: input.difficulty,
      data: input.data,
    });
    const outcome = await this.levels.save(level);
    return { level, outcome };
  }
}

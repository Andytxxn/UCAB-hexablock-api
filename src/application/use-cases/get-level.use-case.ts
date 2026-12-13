import { LevelDefinition } from '../../domain/levels/level-definition';
import { LevelNotFoundError } from '../../domain/levels/level-errors';
import { toLevelNumber } from '../../domain/levels/level-number';
import { GetLevelInput, IGetLevelUseCase } from '../ports/in/levels.port';
import { IGameCatalog } from '../ports/out/game-catalog.port';
import { ILevelRepository } from '../ports/out/level-repository.port';
import { levelBasedGame } from './level-based-game';

/** One level of a level-based game, by its number. */
export class GetLevelUseCase implements IGetLevelUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly levels: ILevelRepository,
  ) {}

  async execute(input: GetLevelInput): Promise<LevelDefinition> {
    const { id: gameId } = await levelBasedGame(this.games, input.gameId);
    const number = toLevelNumber(input.number);
    const level = await this.levels.findByNumber(gameId, number);
    if (level === null) {
      throw new LevelNotFoundError(gameId, number);
    }
    return level;
  }
}

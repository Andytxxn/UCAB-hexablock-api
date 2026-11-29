import { LevelDefinition } from '../../domain/levels/level-definition';
import { GetLevelsInput, IGetLevelsUseCase } from '../ports/in/levels.port';
import { IGameCatalog } from '../ports/out/game-catalog.port';
import { ILevelRepository } from '../ports/out/level-repository.port';
import { levelBasedGame } from './level-based-game';

/** Every level of one level-based game, sorted by number. One use case for every variant. */
export class GetLevelsUseCase implements IGetLevelsUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly levels: ILevelRepository,
  ) {}

  async execute(input: GetLevelsInput): Promise<readonly LevelDefinition[]> {
    const { id: gameId } = await levelBasedGame(this.games, input.gameId);
    return this.levels.findAll(gameId);
  }
}

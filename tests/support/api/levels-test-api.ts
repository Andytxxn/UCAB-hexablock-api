import { LevelSaveOutcome } from '../../../src/application/ports/out/level-repository.port';
import { GetLevelUseCase } from '../../../src/application/use-cases/get-level.use-case';
import { GetLevelsUseCase } from '../../../src/application/use-cases/get-levels.use-case';
import { SaveLevelUseCase } from '../../../src/application/use-cases/save-level.use-case';
import { LevelDefinition } from '../../../src/domain/levels/level-definition';
import { InvalidLevelError, LevelNotFoundError } from '../../../src/domain/levels/level-errors';
import { toGameId } from '../../../src/domain/progress/game-id';
import { GameNotFoundError } from '../../../src/domain/progress/progress-errors';
import { FakeGameCatalog } from '../doubles/fake-game-catalog';
import { InMemoryLevelRepository } from '../doubles/in-memory-level.repository';
import { LevelMother } from '../mothers/level-mother';
import { levelView } from '../views';

/** What an admin sends to save a level; its game and number are in the address. */
export interface LevelBody {
  readonly difficulty: string;
  readonly data: unknown;
}

/** A level as the API gives it. */
export interface LevelGiven extends LevelBody {
  readonly id: string;
  readonly gameId: string;
  readonly number: number;
}

/**
 * Testing API of the level definitions (API-04, API-05): listing the levels of a game, reading one and
 * saving one, over an in-memory repository. Hexa Fit and Hexa Sort are the level games; Hexa Lines is
 * registered too, but endless. Who may save a level is the aspects' business, not tested here.
 */
export class LevelsTestAPI {
  private readonly games = new FakeGameCatalog(['hexa-lines', 'hexa-fit', 'hexa-sort']);
  private readonly repository = new InMemoryLevelRepository();
  private readonly existing: LevelDefinition[] = [];
  private listed: readonly LevelDefinition[] = [];
  private level?: LevelDefinition;
  private outcome?: LevelSaveOutcome;
  private error?: unknown;

  givenALevel(game: string, number: number, body: Partial<LevelBody> = {}): this {
    this.existing.push(LevelMother.of({ gameId: game, number, ...body }));
    return this;
  }

  async whenTheLevelsAreAskedOf(game: string): Promise<this> {
    return this.attempt(async () => {
      this.listed = await new GetLevelsUseCase(this.games, this.repository).execute({
        gameId: game,
      });
    });
  }

  async whenLevelIsAsked(game: string, number: number): Promise<this> {
    return this.attempt(async () => {
      this.level = await new GetLevelUseCase(this.games, this.repository).execute({
        gameId: game,
        number,
      });
    });
  }

  async whenLevelIsSaved(game: string, number: number, body: LevelBody): Promise<this> {
    return this.attempt(async () => {
      const saved = await new SaveLevelUseCase(this.games, this.repository).execute({
        gameId: game,
        number,
        ...body,
      });
      this.level = saved.level;
      this.outcome = saved.outcome;
    });
  }

  /** The ids of the levels listed, in the order they come. */
  thenTheLevelsListedAre(...ids: string[]): this {
    expect(this.error).toBeUndefined();
    expect(this.listed.map((level) => level.id)).toEqual(ids);
    return this;
  }

  /** The level the caller gets back. */
  thenTheLevelGivenIs(level: LevelGiven): this {
    expect(this.level && levelView(this.level)).toEqual(level);
    return this;
  }

  thenTheLevelWas(outcome: 'created' | 'replaced'): this {
    expect(this.outcome).toBe(outcome);
    return this;
  }

  async thenTheLevelStoredIs(game: string, number: number, body: LevelBody): Promise<this> {
    const stored = await this.repository.findByNumber(toGameId(game), number);
    expect(stored && { difficulty: stored.difficulty, data: stored.data }).toEqual(body);
    return this;
  }

  async thenTheGameHasNoLevelsStored(game: string): Promise<this> {
    expect(await this.repository.findAll(toGameId(game))).toEqual([]);
    return this;
  }

  thenTheGameIsNotFound(): this {
    expect(this.error).toBeInstanceOf(GameNotFoundError);
    return this;
  }

  thenTheLevelIsNotFound(): this {
    expect(this.error).toBeInstanceOf(LevelNotFoundError);
    return this;
  }

  thenTheLevelIsRefused(): this {
    expect(this.error).toBeInstanceOf(InvalidLevelError);
    return this;
  }

  /** Stores the levels the test gave, runs the use case and keeps its error. */
  private async attempt(useCase: () => Promise<void>): Promise<this> {
    for (const level of this.existing) await this.repository.save(level);
    try {
      await useCase();
    } catch (error) {
      this.error = error;
    }
    return this;
  }
}

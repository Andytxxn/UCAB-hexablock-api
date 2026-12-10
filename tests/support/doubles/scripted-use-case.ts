import { IUseCase } from '../../../src/application/ports/in/use-case';

/**
 * Inner use case for the cache aspect. Each run returns `<input>#<run number>`, so a test can tell a
 * fresh result from a cached one; the runs listed in `failingRuns` reject instead.
 */
export class ScriptedUseCase implements IUseCase<string, string> {
  runs = 0;

  constructor(private readonly failingRuns: readonly number[] = []) {}

  execute(input: string): Promise<string> {
    this.runs += 1;
    if (this.failingRuns.includes(this.runs)) {
      return Promise.reject(new Error(`run ${this.runs} failed`));
    }
    return Promise.resolve(`${input}#${this.runs}`);
  }
}

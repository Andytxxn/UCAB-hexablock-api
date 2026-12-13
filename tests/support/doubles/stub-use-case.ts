import { IUseCase } from '../../../src/application/ports/in/use-case';

type Outcome<TOut> = { readonly result: TOut } | { readonly error: Error };

/**
 * Inner use case for the aspects: resolves with a fixed result or rejects with a fixed error.
 * Same fake as the game client (UCAB-hexablock-game, tests/support/doubles/stub-use-case.ts).
 */
export class StubUseCase<TIn, TOut> implements IUseCase<TIn, TOut> {
  executed = false;

  private constructor(private readonly outcome: Outcome<TOut>) {}

  static returning<TIn, TOut>(result: TOut): StubUseCase<TIn, TOut> {
    return new StubUseCase<TIn, TOut>({ result });
  }

  static failing<TIn, TOut>(error: Error): StubUseCase<TIn, TOut> {
    return new StubUseCase<TIn, TOut>({ error });
  }

  execute(_input: TIn): Promise<TOut> {
    this.executed = true;
    if ('error' in this.outcome) {
      return Promise.reject(this.outcome.error);
    }
    return Promise.resolve(this.outcome.result);
  }
}

/** Inner use case that returns what it receives, so a test can see what an aspect passed on. */
export class EchoUseCase<TIn> implements IUseCase<TIn, TIn> {
  execute(input: TIn): Promise<TIn> {
    return Promise.resolve(input);
  }
}

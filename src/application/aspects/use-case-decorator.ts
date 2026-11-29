import { IUseCase } from '../ports/in/use-case';

/**
 * Base of the aspects (Decorator pattern): a use case that wraps another one. Because it works over the
 * generic `IUseCase`, any aspect applies to every use case, and so to the four variants, unchanged.
 *
 * Same base class as the game client (UCAB-hexablock-game, src/application/aspects/
 * use-case-decorator.ts), plus `TInnerIn`: on the server an aspect may hand the inner use case a
 * different input than it receives (the authorization aspect turns a token into an actor). It
 * defaults to `TIn`, so an aspect that passes the input through declares only `<TIn, TOut>`.
 */
export abstract class UseCaseDecorator<TIn, TOut, TInnerIn = TIn> implements IUseCase<TIn, TOut> {
  protected constructor(protected readonly inner: IUseCase<TInnerIn, TOut>) {}

  abstract execute(input: TIn): Promise<TOut>;
}

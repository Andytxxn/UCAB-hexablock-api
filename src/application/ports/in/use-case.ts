/**
 * Input port shared by every use case. A single `execute` lets the aspects (decorators in
 * `application/aspects`) wrap any use case without knowing which one it is.
 *
 * Same interface as the game client (UCAB-hexablock-game, src/application/ports/in/use-case.ts).
 */
export interface IUseCase<TIn, TOut> {
  execute(input: TIn): Promise<TOut>;
}

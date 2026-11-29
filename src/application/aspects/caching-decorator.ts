import { IUseCase } from '../ports/in/use-case';
import { IClock } from '../ports/out/clock.port';
import { UseCaseDecorator } from './use-case-decorator';

export interface CachingOptions<TIn> {
  /** Inputs with the same key share one cached result; it must ignore what does not change it. */
  readonly keyOf: (input: TIn) => string;
  /** How long a result is served from the cache, in milliseconds. */
  readonly ttlMs: number;
  /** Upper bound on cached keys, so callers cannot grow the cache without limit. */
  readonly maxEntries: number;
}

interface Entry<TOut> {
  readonly expiresAt: number;
  readonly result: Promise<TOut>;
}

/**
 * Result cache aspect: serves the result of the wrapped use case for `ttlMs` after it was computed,
 * without running it again. Works over any `IUseCase`, so it applies to every use case unchanged.
 *
 * - The pending promise is cached, so concurrent calls with the same key run the use case once.
 * - A failure is not cached: the entry is dropped and the next call runs the use case again.
 * - When `maxEntries` keys are cached, expired entries go first, then the oldest one.
 *
 * The cache lives in the process: a result may be up to `ttlMs` old, and each instance of the API
 * keeps its own copy.
 */
export class CachingDecorator<TIn, TOut> extends UseCaseDecorator<TIn, TOut> {
  private readonly entries = new Map<string, Entry<TOut>>();

  constructor(
    inner: IUseCase<TIn, TOut>,
    private readonly clock: IClock,
    private readonly options: CachingOptions<TIn>,
  ) {
    super(inner);
  }

  execute(input: TIn): Promise<TOut> {
    const key = this.options.keyOf(input);
    const now = this.clock.now().getTime();
    const cached = this.entries.get(key);
    if (cached && cached.expiresAt > now) {
      return cached.result;
    }
    this.entries.delete(key);
    this.makeRoom(now);

    const result = this.inner.execute(input);
    this.entries.set(key, { expiresAt: now + this.options.ttlMs, result });
    // Only drops the entry; the caller still receives the rejection through `result`.
    result.catch(() => {
      if (this.entries.get(key)?.result === result) this.entries.delete(key);
    });
    return result;
  }

  private makeRoom(now: number): void {
    if (this.entries.size < this.options.maxEntries) return;
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
    // A Map iterates in insertion order, so its first key is the oldest entry.
    const oldest = this.entries.keys().next();
    if (this.entries.size >= this.options.maxEntries && !oldest.done) {
      this.entries.delete(oldest.value);
    }
  }
}

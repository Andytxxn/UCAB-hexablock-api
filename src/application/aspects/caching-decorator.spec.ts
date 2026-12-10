import { ManualClock } from '../../../tests/support/doubles/manual-clock';
import { ScriptedUseCase } from '../../../tests/support/doubles/scripted-use-case';
import { CachingDecorator, CachingOptions } from './caching-decorator';

const TTL_MS = 30_000;

const options = (overrides: Partial<CachingOptions<string>> = {}): CachingOptions<string> => ({
  keyOf: (input) => input,
  ttlMs: TTL_MS,
  maxEntries: 100,
  ...overrides,
});

// Counting runs of the inner use case is the behaviour under test: a cache must not run it twice.
describe('CachingDecorator', () => {
  let clock: ManualClock;

  beforeEach(() => {
    clock = new ManualClock();
  });

  it('should_return_the_cached_result_without_running_inner_when_key_repeats_within_ttl', async () => {
    // Arrange
    const inner = new ScriptedUseCase();
    const useCase = new CachingDecorator(inner, clock, options());
    await useCase.execute('hexa-lines');
    clock.advance(TTL_MS - 1);

    // Act
    const result = await useCase.execute('hexa-lines');

    // Assert
    expect(result).toBe('hexa-lines#1');
    expect(inner.runs).toBe(1);
  });

  it('should_run_inner_again_when_ttl_has_elapsed', async () => {
    // Arrange
    const inner = new ScriptedUseCase();
    const useCase = new CachingDecorator(inner, clock, options());
    await useCase.execute('hexa-lines');
    clock.advance(TTL_MS);

    // Act
    const result = await useCase.execute('hexa-lines');

    // Assert
    expect(result).toBe('hexa-lines#2');
  });

  it('should_run_inner_for_each_key_when_keys_differ', async () => {
    // Arrange
    const inner = new ScriptedUseCase();
    const useCase = new CachingDecorator(inner, clock, options());
    await useCase.execute('hexa-lines');

    // Act
    const result = await useCase.execute('hexa-fit');

    // Assert
    expect(result).toBe('hexa-fit#2');
  });

  it('should_share_a_cached_result_when_inputs_map_to_the_same_key', async () => {
    // Arrange
    const inner = new ScriptedUseCase();
    const useCase = new CachingDecorator(
      inner,
      clock,
      options({ keyOf: (input) => input.toLowerCase() }),
    );
    await useCase.execute('hexa-lines');

    // Act
    const result = await useCase.execute('HEXA-LINES');

    // Assert
    expect(result).toBe('hexa-lines#1');
  });

  it('should_not_cache_the_failure_when_inner_fails', async () => {
    // Arrange
    const inner = new ScriptedUseCase([1]);
    const useCase = new CachingDecorator(inner, clock, options());
    await expect(useCase.execute('hexa-lines')).rejects.toThrow('run 1 failed');

    // Act
    const result = await useCase.execute('hexa-lines');

    // Assert
    expect(result).toBe('hexa-lines#2');
  });

  it('should_run_inner_once_when_the_same_key_is_requested_concurrently', async () => {
    // Arrange
    const inner = new ScriptedUseCase();
    const useCase = new CachingDecorator(inner, clock, options());

    // Act
    const results = await Promise.all([
      useCase.execute('hexa-lines'),
      useCase.execute('hexa-lines'),
    ]);

    // Assert
    expect(results).toEqual(['hexa-lines#1', 'hexa-lines#1']);
    expect(inner.runs).toBe(1);
  });

  it('should_drop_the_oldest_entry_when_the_cache_is_full', async () => {
    // Arrange
    const inner = new ScriptedUseCase();
    const useCase = new CachingDecorator(inner, clock, options({ maxEntries: 2 }));
    await useCase.execute('first');
    await useCase.execute('second');
    await useCase.execute('third');

    // Act
    const results = [await useCase.execute('second'), await useCase.execute('first')];

    // Assert
    expect(results).toEqual(['second#2', 'first#4']);
  });
});

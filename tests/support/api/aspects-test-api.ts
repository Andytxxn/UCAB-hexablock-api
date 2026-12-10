import { AuthorizationDecorator } from '../../../src/application/aspects/authorization-decorator';
import { CachingDecorator } from '../../../src/application/aspects/caching-decorator';
import { ForbiddenError } from '../../../src/application/aspects/forbidden-error';
import { NotAuthenticatedError } from '../../../src/application/aspects/not-authenticated-error';
import { RequireRoleDecorator } from '../../../src/application/aspects/require-role-decorator';
import { Actor, ActorRequest } from '../../../src/application/ports/in/actor';
import { IUseCase } from '../../../src/application/ports/in/use-case';
import { Role } from '../../../src/domain/user/user';
import { FakeTokenVerifier } from '../doubles/fake-token-verifier';
import { ManualClock } from '../doubles/manual-clock';
import { ScriptedUseCase } from '../doubles/scripted-use-case';
import { EchoUseCase, StubUseCase } from '../doubles/stub-use-case';

const VALID_TOKEN = 'a valid token';
const INPUT = 'the input';

/** What the caller sends as its access token. */
export type TokenSent = 'a valid token' | 'no token' | 'a token that is not valid';

const TOKENS: Record<TokenSent, string> = {
  'a valid token': VALID_TOKEN,
  'no token': '',
  'a token that is not valid': 'a forged token',
};

/**
 * Testing API of the aspects (AOP): authorization, role check and result cache, each one a decorator over
 * a use case. The wrapped use case is a fake: one that answers what it receives, so a test sees what the
 * aspect handed it, or one that fails. For the cache it answers `<input>#<run>`, so a fresh answer is told
 * from a cached one, and the clock only moves when the test moves it.
 */
export class AspectsTestAPI {
  private readonly tokens = new FakeTokenVerifier();
  private useCaseFails = false;
  private readonly failure = new Error('the use case failed');
  private stub?: StubUseCase<unknown, unknown>;
  private answer?: unknown;
  private error?: unknown;

  private readonly clock = new ManualClock();
  private cacheFor = 30_000;
  private cacheSize = 100;
  private failingRuns: number[] = [];
  private readonly earlier: (() => Promise<unknown>)[] = [];
  private scripted?: ScriptedUseCase;
  private cached?: CachingDecorator<string, string>;
  private answers: string[] = [];

  /** The valid token is the one of this user. */
  givenTheValidTokenIsOf(userId: string, role: Role): this {
    this.tokens.accept(VALID_TOKEN, { userId, username: 'the-user', role });
    return this;
  }

  givenTheUseCaseFails(): this {
    this.useCaseFails = true;
    return this;
  }

  /** How long an answer is served from the cache, and how many answers it keeps at most. */
  givenTheCacheKeepsAnswers(milliseconds: number, atMost = 100): this {
    this.cacheFor = milliseconds;
    this.cacheSize = atMost;
    return this;
  }

  /** Counted from the first time the use case runs. */
  givenTheRunOfTheUseCaseFails(run: number): this {
    this.failingRuns.push(run);
    return this;
  }

  givenItWasAlreadyAskedFor(...inputs: string[]): this {
    for (const input of inputs) {
      this.earlier.push(() =>
        this.cachedUseCase()
          .execute(input)
          .catch(() => undefined),
      );
    }
    return this;
  }

  givenTimePasses(milliseconds: number): this {
    this.earlier.push(() => Promise.resolve(this.clock.advance(milliseconds)));
    return this;
  }

  /** A use case behind the authorization aspect, which answers with the request it receives. */
  async whenTheProtectedUseCaseIsCalledWith(token: TokenSent): Promise<this> {
    const protectedUseCase = new AuthorizationDecorator(
      this.inner<ActorRequest<string>>(),
      this.tokens,
    );
    return this.run(() => protectedUseCase.execute({ accessToken: TOKENS[token], input: INPUT }));
  }

  /** A use case only an admin may run, which answers with the input it receives. */
  async whenTheAdminOnlyUseCaseIsCalledByA(role: Role): Promise<this> {
    const adminOnly = new RequireRoleDecorator(this.inner<string>(), 'admin');
    const actor: Actor = { userId: 'the-caller', role };
    return this.run(() => adminOnly.execute({ actor, input: INPUT }));
  }

  async whenTheCachedUseCaseIsAskedFor(input: string): Promise<this> {
    return this.whenItIsAskedAtTheSameTimeFor(input);
  }

  /** Every call starts before any of them has an answer. */
  async whenItIsAskedAtTheSameTimeFor(...inputs: string[]): Promise<this> {
    for (const step of this.earlier) await step();
    try {
      this.answers = await Promise.all(inputs.map((input) => this.cachedUseCase().execute(input)));
    } catch (error) {
      this.error = error;
    }
    return this;
  }

  /** The use case ran and received the actor of the token together with the input. */
  thenTheUseCaseReceivesTheActor(userId: string, role: Role): this {
    expect(this.answer).toEqual({ actor: { userId, role }, input: INPUT });
    return this;
  }

  /** The use case ran and received the input alone, with no actor. */
  thenTheUseCaseReceivesOnlyTheInput(): this {
    expect(this.answer).toBe(INPUT);
    return this;
  }

  thenTheCallerIsRefusedAsNotAuthenticated(): this {
    expect(this.error).toBeInstanceOf(NotAuthenticatedError);
    return this;
  }

  thenTheCallerIsRefusedAsForbidden(): this {
    expect(this.error).toBeInstanceOf(ForbiddenError);
    return this;
  }

  thenTheUseCaseDidNotRun(): this {
    expect(this.stub?.executed).toBe(false);
    return this;
  }

  thenTheErrorOfTheUseCaseReachesTheCaller(): this {
    expect(this.error).toBe(this.failure);
    return this;
  }

  /** What each call of the test's action got back, in order: `<input>#<run of the use case>`. */
  thenTheAnswersAre(...answers: string[]): this {
    expect(this.error).toBeUndefined();
    expect(this.answers).toEqual(answers);
    return this;
  }

  /** How many times the wrapped use case ran, counting the earlier calls: not running it again is the cache. */
  thenTheUseCaseRanTimes(runs: number): this {
    expect(this.scripted?.runs).toBe(runs);
    return this;
  }

  thenTheCallFails(): this {
    expect(this.error).toBeInstanceOf(Error);
    return this;
  }

  /** The fake use case an aspect wraps: it answers what it receives, or it does not run or fails. */
  private inner<TIn>(): IUseCase<TIn, unknown> {
    if (this.useCaseFails) {
      this.stub = StubUseCase.failing<unknown, unknown>(this.failure);
      return this.stub;
    }
    // Wrapped so a test can also see that a refused call never reached the use case.
    const echo = new EchoUseCase<TIn>();
    const stub = StubUseCase.returning<unknown, unknown>(undefined);
    this.stub = stub;
    return { execute: async (input) => (await stub.execute(input), echo.execute(input)) };
  }

  private cachedUseCase(): CachingDecorator<string, string> {
    if (!this.cached) {
      this.scripted = new ScriptedUseCase(this.failingRuns);
      this.cached = new CachingDecorator(this.scripted, this.clock, {
        // Inputs that differ only in case share an answer.
        keyOf: (input) => input.toLowerCase(),
        ttlMs: this.cacheFor,
        maxEntries: this.cacheSize,
      });
    }
    return this.cached;
  }

  private async run(call: () => Promise<unknown>): Promise<this> {
    try {
      this.answer = await call();
    } catch (error) {
      this.error = error;
    }
    return this;
  }
}

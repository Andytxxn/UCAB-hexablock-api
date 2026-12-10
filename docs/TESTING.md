# Clean testing guide

How tests are written in this repository. It is the same test architecture as the game client
(`UCAB-hexablock-game`, `docs/TESTING.md`), applied to the API. What is implemented is listed, test by test,
in `docs/TEST_PLAN.md`.

**Sources.** The two classes "Testing API + Object Mother" and "Testing en DDD con Arquitectura de Pruebas",
Khorikov (_Unit Testing_, chapters 2 to 4), Martin (_Clean Architecture_, chapter 28), `docs/SPEC.md`
section 8 and the "Testing" section of `CLAUDE.md`.

**Priority.** Few good tests beat many bad ones. A test that does not state a business rule, or that breaks
when the code is refactored without changing behaviour, is a cost: delete it.

## 1. What a clean test is

A clean test is the **specification of one business rule**, written in the words of the product, that a
person who knows the game but not the code can read. It:

1. **Reads as a story**: given a situation, when one thing is done, then this happens.
2. **Says what, never how**: no constructors, no wiring, no test doubles, no framework, no database.
3. **Depends on nothing but its Testing API**: that is its only import.
4. **Survives refactoring**: renaming or splitting a class, or adding a constructor argument, does not
   touch it. Only a change in a business rule does.
5. **States one behaviour**, with expected values written as literals.

**What gets a suite.** Aggregates and use cases, grouped by business area: the user account, a player's
progress, the ranking, a level definition; accounts, progress sync, leaderboards, levels, the aspects. Their
building blocks (`Email`, `Username`, `Password`, `LevelRecord`, `GameId`, `toLevelNumber`) get **no suite of
their own**: the suite of the aggregate or use case that uses them covers them.

## 2. Test architecture

| Level | What it is | It defines | It may import |
| --- | --- | --- | --- |
| 1. Test (`it`) | The specification | **What** happens, in business language | Its Testing API, nothing else |
| 2. Testing API | A class with `given…`, `when…`, `then…` methods | **The scenario**: which use case runs and how it is wired | Production code, Object Mothers, test doubles |
| 3. Object Mother | A static factory of domain objects | **The data**: valid users, progress and levels in named states | Domain code only |
| Test doubles | Hand-written fakes of the ports | The boundaries: repositories, clock, id generator, hasher, tokens | The port they implement |

**The test never talks to the Object Mother or to a fake.** Only the Testing API does. All structural
coupling lives in levels 2 and 3: when `RegisterUserUseCase` gets a new constructor argument, one Testing
API changes and no test does.

## 3. Level 1: the test

```ts
import { ProgressSyncTestAPI } from '../../support/api/progress-sync-test-api';

describe('Progress on the backend: reading it and syncing what a device sends (API-02, API-03)', () => {
  it('should_store_the_progress_of_the_device_when_nothing_was_stored', async () => {
    // Arrange
    const progress = new ProgressSyncTestAPI();

    // Act
    await progress.whenThePlayerSyncs('hexa-lines', { highScore: 500, records: [] });

    // Assert
    progress.thenTheAnswerIs('hexa-lines', { highScore: 500, records: [] });
    await progress.thenTheProgressStoredIs('hexa-lines', { highScore: 500, records: [] });
  });
});
```

- **One import**: the Testing API. From Jest only `describe`, `it` and `it.each`.
- **No `expect`**, no `new` other than the Testing API, no `beforeEach`, no shared variables, no logic.
- **One `when…` per test.** A move that sets the scene is a `given…`.
- **Names**: `should_[expected_result]_when_[condition]`, with `// Arrange`, `// Act`, `// Assert`.
- **One suite per file**, named after the aggregate or business area (`progress-sync.spec.ts`), never after
  a class (`sync-progress.use-case.spec.ts`). Its `describe` cites the requirement ids of `docs/SPEC.md`.
- **A negative outcome has its own `then…`** (`thenNothingIsStored()`), never a magic argument.
- **Titles of `it.each`.** Jest replaces a `$variable` only when it ends the title
  (`'should_refuse_the_progress_when_$problem'`): followed by `_`, it is read as part of the name. For one
  value use `%s` or `%i` with a flat list.

## 4. Level 2: the Testing API

One class per business area, in `tests/support/api/`.

- **`given…`** records one fact and returns `this`. It builds objects only through an Object Mother.
  Defaults give a valid scenario, so a test states only what matters to its rule.
- **`when…`** runs exactly one action on the real system and keeps what came out: the answer or the error.
  A use case is asynchronous, so the test awaits its `when…`; the `given…` facts are stored in the fake
  repositories right before the action.
- **`then…`** asserts on an **outcome**: the answer, the error, what the in-memory repository now holds. It
  is the only place where `expect` appears. Interactions are asserted only when the interaction is the
  behaviour (the cache did not run the use case again).
- **The system under test is real and is wired here, once**, through the entry point the application uses
  (`execute` of a use case, `create` of an aggregate).
- **Parameters are plain data**, in the shape the API speaks: a progress is
  `{ highScore, records: [{ number, stars, bestScore, completed }] }`.

| Testing API | Area | Entry point it drives |
| --- | --- | --- |
| `UserAccountTestAPI` | Who registers and the rules of a username, an email and a password | `Username`, `Email`, `Password`, `User.register` |
| `ProgressTestAPI` | A player's progress and the merge that resolves a sync | `PlayerProgress.create`, `merge` |
| `RankingTestAPI` | How scores become the rows of a leaderboard | `rankScores` |
| `LevelDefinitionTestAPI` | The common part of a level and the section of its game | `LevelDefinition.create` |
| `AccountsTestAPI` | Registering, logging in, changing a role | `RegisterUserUseCase`, `LoginUseCase`, `ChangeUserRoleUseCase` |
| `ProgressSyncTestAPI` | Reading and syncing progress | `GetProgressUseCase`, `SyncProgressUseCase` |
| `LeaderboardTestAPI` | The best players of a game or of a level | `GetLeaderboardUseCase` |
| `LevelsTestAPI` | Listing, reading and saving levels | `GetLevelsUseCase`, `GetLevelUseCase`, `SaveLevelUseCase` |
| `AspectsTestAPI` | Authorization, role check and result cache over a fake use case | The three decorators' `execute` |

## 5. Level 3: the Object Mother

A class with static methods that returns domain objects in **valid states**, built with the real factories
(`User.register`, `PlayerProgress.create`, `LevelDefinition.create`), in `tests/support/mothers/`:
`UserMother`, `ProgressMother`, `LevelMother`. Used by Testing APIs and by the integration suites, never by
a unit test. A fresh object on every call; no assertions, no fakes.

## 6. Test doubles

Hand-written fakes that implement a **port**, in `tests/support/doubles/`: in-memory repositories, the
leaderboard query, the game catalog, the clocks, the id generator, the password hasher, the token service
and verifier, and the stub use cases the aspects wrap. No mocking library, no `jest.fn`, no `jest.mock`.
Domain objects and the unit under test are never replaced.

## 7. Integration, end-to-end, contract and architecture

These do not go through a Testing API: what they specify is the adapter itself.

- **Integration** (`tests/integration/`): the real adapters called directly, with `expect`. The database is
  PGlite in memory with every migration applied (`tests/support/doubles/test-database.ts`), one per test.
  One suite per thing covered, named after it (`stored-progress.spec.ts`, not
  `drizzle-progress.repository.spec.ts`): what the repositories store, password hashing, access tokens,
  level files, the settings read from the environment.
- **End-to-end** (`tests/e2e/`): the real `AppModule` over PGlite, called over HTTP with supertest
  (`tests/support/test-app.ts`). They assert on status codes and bodies, which is what the game client
  relies on. They run with `npm run test:e2e`.
- **Each rule is stated once, at the lowest level that can prove it.** A rule of the domain (a tie in a
  ranking, the limit of a leaderboard, an invalid username) is a unit test and is not repeated through a
  repository or over HTTP. An end-to-end test is for what only a request can prove: that the endpoint is
  wired, who may call it, how an error becomes a response, what the request validation refuses before a use
  case runs, and that data is kept apart by game. One or two rows per rule in an `it.each` are enough.
- **Contract** (`tests/contract/game-client.pact.spec.ts`): the provider side of the Pact contract with the
  game client. Pact replays every interaction of `tests/contract/pacts/hexablock-game-hexablock-api.json`,
  a copy of the file the game generates, against the real app listening on a local port over PGlite. Before
  each interaction the database is emptied and the states it names are set up through the API itself; a
  request that carries the example token of the contract gets the token of the player the state signed in.
  It is one Jest test for the whole file. When the game changes a call, copy its pact file again; a new
  provider state needs a handler in this suite (`docs/TEST_PLAN.md`, section 5).
- **Architecture** (`tests/architecture/`): they scan the source files. `dependency-rule.spec.ts` fails when
  an import points outward or an inner ring imports a framework. `test-separation.spec.ts` fails when a test
  file is under `src/`, when production code imports `tests/`, or when a unit test imports anything but its
  Testing API or uses `expect`, `jest.fn` or `jest.mock`.

The rest of this guide still applies to them: `should_…_when_…` names, AAA, hand-written fakes only for what
is outside the API, expected values as literals.

## 8. Where tests live

No test file under `src/`. Jest looks only in `tests/`.

```
tests/
├── unit/
│   ├── domain/          # the user account, progress, the ranking, a level definition
│   └── application/     # the use cases by business area, and the aspects
├── integration/         # real adapters over PGlite in memory, security, level files, settings
├── e2e/                 # the HTTP endpoints of the real app, with supertest
├── contract/            # provider verification of the game client's pact, and the pact file
├── architecture/        # dependency rule, test separation
└── support/             # not tests
    ├── api/             #   Testing APIs
    ├── mothers/         #   Object Mothers
    ├── doubles/         #   fakes of the ports, the in-memory database
    ├── views.ts         #   plain views of a progress and a level, to compare with toEqual
    └── test-app.ts      #   the real app over a test database, for the e2e suites
```

Test files end in `.spec.ts` (`.e2e-spec.ts` for the end-to-end ones), as NestJS names them.

## 9. TDD with this architecture

1. Write the test with the `given…`, `when…`, `then…` you wish existed. It does not compile: the first red.
2. Add the methods to the Testing API (and the Mother states they need) until it fails on the assertion,
   for the right reason.
3. Write the minimum production code to pass. Refactor with the suite green; the tests must not change.

A bug fix starts with a test that reproduces the bug in business words. When a test is written for
behaviour that already exists, see it fail once: break the rule in the production code, watch the test fail
for the right reason, and restore it.

## 10. Review checklist

- [ ] A unit test imports only its Testing API.
- [ ] No `expect`, `new` (other than the Testing API), `beforeEach`, `jest.fn` or `jest.mock` in it.
- [ ] Name `should_…_when_…`; `// Arrange`, `// Act`, `// Assert`; one `when…`.
- [ ] One suite per file; the `describe` names an aggregate or a business area and cites the requirement ids.
- [ ] Expected values are literals.
- [ ] `then…` methods assert on outcomes, not on calls, unless the call is the behaviour.
- [ ] The Testing API drives the real system through the entry point the application uses.
- [ ] Object Mothers build valid objects and return a fresh one each time.
- [ ] Fakes exist only for ports.
- [ ] It was seen failing for the right reason.

# HexaBlock Suite — API (backend)

REST API of HexaBlock Suite: users, progress, scores and
level definitions for the four variants (Hexa Lines, Hexa Fit, Hexa Sort, Hexa Merge).
The client lives in the sibling repository `UCAB-hexablock-game`.

## Status

- **Stack (decided 2026-11-22):** TypeScript (strict), NestJS, PostgreSQL, Drizzle ORM, JWT + argon2,
  Swagger, Jest + supertest + PGlite, Docker Compose. Node.js 24.20, npm only.
- Domain and use cases stay framework-free: no NestJS or Drizzle imports there.
- Commands: install `npm ci` · lint `npm run lint` · test `npm test` · run `npm run start:dev`

## Specification

- `docs/SPEC.md` holds every requirement of this repository, taken from the project statement, each with
  an id (`API-03`, `TST-07`). It says **what** must be built; this file says how the team works.
- Before planning, implementing or reviewing a task, read the sections of the spec the task touches and cite
  the requirement ids in the plan and in the pull request. Do not rely on memory of the statement.
- If a task, a design or existing code contradicts the spec, stop and say so. Section 14, "Left to the
  team", lists what the statement leaves open: ask, do not decide.
- Sections: 1 Product · 2 The four variants, seen from the backend · 3 Functional requirements ·
  4 Clean Architecture · 5 SOLID · 6 Design patterns · 7 AOP · 8 Testing · 9 Diagrams · 10 README · 11 Git ·
  12 AI usage · 13 Deliverables and team · 14 Left to the team · 15 References

## Engineering rules

- **Clean Architecture**, four layers, dependencies point inward only. Domain and use cases import nothing
  from frameworks, the database or HTTP.
- **`gameId` is a mandatory dimension**: one progress entry per user per variant; leaderboards per `gameId`
  (and per level for Hexa Fit and Hexa Sort). No use case, endpoint or table is duplicated per game.
- **One generic level schema** with a `gameId`-specific section. Levels can be added without an app update.
- JWT authentication, Swagger / OpenAPI documentation, consistent HTTP error responses.
- **SOLID and GoF patterns**: each one used must be documentable in the README with a real code reference.
- **AOP without AOP libraries**: decorators or proxies over use cases (logging, error handling, auth, cache).
  No logger calls inside business code.
- **Tests**: TDD, see "Testing" below.
- Code, comments, commits, pull requests and the README are written **in English**.

## Testing (TDD, statement section 3.6)

- **TDD is mandatory.** Red → green → refactor: write a failing test that states the expected behaviour, run
  it and see it fail for the right reason, write the minimum code to pass, then refactor with the suite green.
  No production code without a test that required it. Bug fixes start with a test that reproduces the bug.
- **AAA** in every test: `// Arrange`, `// Act`, `// Assert` blocks, one action per test.
- **Names**: `should_[expected_result]_when_[condition]`, e.g.
  `should_clear_three_lines_when_piece_completes_all_axes`.
- **Behaviour, not implementation.** Assert on outputs, returned state, persisted data, HTTP responses or what
  the user sees, through the public API of the unit. Do not assert on private methods, internal fields, call
  order or how many times a collaborator was called, unless that interaction *is* the behaviour (e.g. a
  cache decorator must not hit the repository twice). A refactor that keeps behaviour must not break tests.
- **Test doubles only at the boundaries** (ports: repositories, network, clock, random generator with a fixed
  seed). Prefer hand-written fakes over mocking libraries; never mock the unit under test or value objects.
- Tests are deterministic and independent: no real network, no shared mutable state, no order dependence.
- **Three levels** for the unit tests (`docs/TESTING.md`, read it before writing a test; `docs/TEST_PLAN.md`
  lists every suite and test):
  - the **test** imports only its Testing API (`tests/support/api/…`): no `expect`, no `new` of production
    code, no fake, no `beforeEach`; one `when…`, expected values as literals, words of the product;
  - the **Testing API** (one per business area) has the `given…` / `when…` / `then…` methods, wires the real
    use case or aggregate once and holds the fakes; `expect` appears only in `then…`;
  - the **Object Mother** (`tests/support/mothers/`) returns valid domain objects built with the real
    factories, and no unit test uses it directly.
- **One suite per aggregate or business area, one file per suite**, named after it
  (`progress-sync.spec.ts`), never after a class. Value objects get no suite of their own.
- **Where tests live.** Everything about testing is under `tests/`: `unit/{domain,application}/`,
  `integration/`, `e2e/`, `architecture/` and `support/{api,mothers,doubles}/`. `src/` holds no test file
  and none may be added there: Jest looks only in `tests/`.
- **Contract** (`tests/contract/game-client.pact.spec.ts`): Pact replays the game client's pact file
  (`tests/contract/pacts/`, a copy of the one `UCAB-hexablock-game` generates) against the real app. A change
  to a status code, an error code or a response field the game reads fails it. When the game changes a
  call, copy its pact file again and add a handler for any new provider state.
- **Integration and end-to-end suites** call the real adapters directly (they import production code and use
  `expect`), with fakes only for what is outside the API. Names and AAA apply to them too.
- **`tests/architecture/` enforces this**: it fails on an import that points outward, on a test file under
  `src/`, on production code that imports `tests/`, and on a unit test that imports anything but its Testing
  API or uses `expect`, `jest.fn` or `jest.mock`.
- In an `it.each` title, `$variable` is only replaced when it ends the title; elsewhere use `%s` or `%i`.
- All suites run in CI on every pull request; a red suite blocks the merge.

Required suites:

- **Unit**: every entity, use case and service in isolation, with fakes for the ports. Includes the AOP
  decorators (logging, error handling, auth, cache) over a fake use case.
- **Integration**: use cases with real repositories on an in-memory database; REST endpoints through an
  HTTP test client, including filtering by `gameId`, auth failures and error responses; save-then-load
  progress end to end for **each** of the four variants.
- **Contract**: provider verification of the consumer contracts published by `UCAB-hexablock-game`
  (Pact or equivalent, https://docs.pact.io/). A change that breaks a contract fails CI.

## Git workflow (enforced by `.githooks/`, CI and branch protection)

- `main` ← `develop` ← working branches. Never commit or push to `main` or `develop`. Never use
  `--no-verify` or `--force`.
- Branches: `<type>/<kebab-case>`, type in `feature|fix|docs|chore|refactor|test|ci`. Start with `/start-task`.
- Commits: Conventional Commits, `type(scope): description` — English, lowercase start, no final period,
  at most 100 characters. Typical scopes: `auth`, `progress`, `leaderboard`, `levels`, `ci`, `readme`.
- **Small, frequent commits**: one logical change each. Never bundle
  unrelated work and never commit on behalf of another member.
- Finish with `/open-pr`: pull request into `develop`.

## AI usage (must always be documented)

- Every prompt is appended automatically to `docs/ai-usage/prompts/<member>.md`. Never edit or delete
  entries there, and stage that file with every commit.
- `AI_USAGE.md` holds **one entry per main use** (a theme such as "agentic harness" or "generic engine"),
  not one per session or PR. Continuing a theme updates its entry (dates, branches, one line in Prompts and
  Result); only a new theme adds an entry. `/open-pr` drafts it. "Team modifications" come from the human:
  ask, never invent.
- Architecture, generics, patterns and principles are **team decisions**: lay out options and trade-offs,
  do not decide silently. Every team member must be able to explain any line of the codebase.
- Generated code ships with tests. Cite non-trivial algorithms or external sources in a comment.
- Never put credentials, API keys or user data in prompts, code or logs.

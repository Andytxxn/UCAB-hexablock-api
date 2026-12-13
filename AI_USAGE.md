# AI Usage Documentation

**Repository:** UCAB-hexablock-api — HexaBlock Suite backend (REST API)
**Last updated:** 2026-12-13

This file is the curated record of how AI tools are used in this project.
The raw, automatic prompt logs (one file per team member) live in [`docs/ai-usage/prompts/`](docs/ai-usage/prompts/).

## Tools Used

| Tool | Version / Model | Role in the team workflow |
| --- | --- | --- |
| Claude Code (Anthropic) | Claude Fable 5.2 (`claude-fable-5-2`), Claude Opus 5.5 (`claude-opus-5-5`) | Repository harness setup: git hooks, conventions check and CI pipeline, automatic AI prompt logging; first-approach design document; testing rules; requirements specification; implementation of the authentication, progress sync, leaderboard and level definitions modules (plans reviewed by the team, TDD); Render deployment; clean testing architecture (Testing API, Object Mother), rewrite of the test suite and Pact provider verification; Clean Architecture and class diagrams; README and licence; domain cleanup (no shared folder, numbered colours) |
| Claude (claude.ai chat) (Anthropic) | Claude Opus 5.5 | Andrea Torres used it to plan the work, write the prompts for Claude Code and review the plans and pull requests before approving them. Those prompts are not logged automatically; they are summarised in the entries of the usage log |

## Usage Log

<!-- One entry per MAIN use of AI (a theme of work such as "agentic harness", "generic engine",
"auth"), not one per session or pull request. When new work continues an existing theme, update that
entry instead of adding a new one: extend the dates and branches, add one line to Prompts and to Result.
Add a new entry only for a new theme. Keep each field short; the raw prompts are in the logs.

### Entry NNN — <theme>

- **Dates:** YYYY-MM-DD → YYYY-MM-DD · **Authors:** <members> · **Branches / PRs:** `<branch>` (#PR), …
- **Task:** <what this use of AI was for>
- **Tool:** <tool and model>
- **Prompts:** <one line per main prompt: date and a faithful one-line summary; literal text in the raw log>
- **Result obtained:** <what the AI produced, one line per prompt above>
- **Team modifications:** <what the team changed in the AI output, and why>
-->

### Entry 001 — Agentic harness and project setup

- **Dates:** 2026-11-21 → 2026-12-13 · **Authors:** Matias Leon, Andrea Torres · **Branches / PRs:** `chore/project-harness` (#1), `docs/solution-first-approach` (#3), `docs/testing-guidelines` (#4), `chore/condense-ai-usage`, `docs/project-spec`, `chore/ci-and-cleanup`, `ci/allow-commit-before-conventions`
- **Task:** Prepare both repositories so the team can work with Claude Code under shared rules (git conventions, pull requests, testing, AI usage documentation) before any stack is chosen, plus a first design proposal to discuss.
- **Tool:** Claude Code — Claude Fable 5.2, Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/matias-leon.md`](docs/ai-usage/prompts/matias-leon.md) and [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-11-21: review the project statement and two reference repositories, then set up a harness that validates commit, branch and PR names, prevents direct pushes and logs every prompt per member.
  - 2026-11-21: from the team's design notes, write one non-binding "solution first approach" document per repository, clearly labelled as AI-generated.
  - 2026-11-22: add the TDD and testing rules of statement section 3.6 to `CLAUDE.md`, and keep `AI_USAGE.md` short by grouping entries by main use instead of by session.
  - 2026-11-28: write `docs/SPEC.md` with every requirement of the statement (features, generics, SOLID, patterns, AOP, tests, deliverables) and make `CLAUDE.md` point agents to it.
  - 2026-11-28: stop tracking `tsconfig.build.tsbuildinfo`, add `.nvmrc` (24.20), add a CI workflow running `npm ci`, lint, test and build on every pull request, and fill in the commands in `CLAUDE.md`, in small commits.
  - 2026-12-13: make the commit check of `conventions.yml` skip, by full SHA and with a comment explaining why, the one commit made before the conventions (`4580a12`), which would fail the `develop` to `main` pull request; change nothing else and verify by simulating the step.
- **Result obtained:**
  - `.githooks/` (commit-msg, pre-commit, pre-push), `.claude/` (prompt-logging and git guard hooks, `/start-task`, `/open-pr`), `.github/workflows/conventions.yml`, the PR template, `CLAUDE.md`, `CONTRIBUTING.md`, `scripts/setup-github.sh` and this file.
  - [`docs/SOLUTION_FIRST_APPROACH.md`](docs/SOLUTION_FIRST_APPROACH.md): proposed layers, ports, patterns, how to add a fifth variant, open questions. Nothing in it is decided.
  - "Testing (TDD)" section in `CLAUDE.md`; this grouped entry format and the matching `/open-pr` instructions.
  - [`docs/SPEC.md`](docs/SPEC.md): the requirements by statement section, each with an id, plus the points the statement leaves to the team; a "Specification" section in `CLAUDE.md`.
  - `.github/workflows/ci.yml` (Node from `.nvmrc`, npm cache), `.nvmrc`, `*.tsbuildinfo` in `.gitignore`, lint/test/run commands in `CLAUDE.md`.
  - An explicit list with that single SHA in the commit check of `conventions.yml`. Simulated on `origin/main..origin/develop`: of 146 commits only that one is skipped and the rest pass; with the list empty the step fails on it, as before.
- **Team modifications:**
  - Matias Leon: _Pending — to be completed by the author after reviewing the generated files._
  - Andrea Torres: after reviewing the first CI workflow, asked to add the end-to-end suite (`npm run test:e2e`) and to make `ci` a required check next to `conventions` in `scripts/setup-github.sh`.
  - Andrea Torres: Found, before opening the release pull request, that the develop to main check would fail on her first commit, made before the conventions existed. Chose to exempt only that full SHA in the CI check, with the reason written next to it, instead of rewording history or bypassing the required checks; the local hooks stay unchanged.

### Entry 002 — Authentication module

- **Dates:** 2026-11-28 → 2026-11-28 · **Authors:** Andrea Torres · **Branches / PRs:** `feature/auth`
- **Task:** Implement user registration and login with JWT (API-01) on Clean Architecture, with Drizzle over PGlite / PostgreSQL, consistent error responses (API-07) and Swagger (API-06), test first.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-11-28: plan an auth module (users table, `User` entity, `RegisterUser` and `Login` use cases with ports, argon2, 7-day JWT, `POST /auth/register` and `/auth/login` returning `{ userId, username, token }`, 409/401/400) and wait for approval before coding.
  - 2026-11-28: approve the plan with the team's answers to the open questions and ask for the fakes in `tests/fakes/` and the e2e tests in `tests/e2e/`.
  - 2026-11-28: carry on with the remaining commits without stopping unless something fails or needs a decision.
- **Result obtained:**
  - A plan listing the files per layer and the spec ids covered, plus four open questions (error format, validation rules, Swagger, validation library).
  - Domain (`Email`, `Username`, `Password`, `User`, domain errors), use cases and ports, argon2 / JWT / Drizzle adapters, the `users` migration, the database connection chosen by environment, the controller, the error filter, Swagger at `/docs` and the README sections; 74 unit and integration tests and 27 e2e tests.
  - Eleven small commits, from `feat(auth): add user entity and value objects` to `docs(readme): document auth setup and environment variables`.
- **Team modifications:**
  - Andrea Torres: reviewed the plan before any code and chose the custom error format `{ error: { code, message } }` with error codes, Swagger in this branch, class-validator, and a single `tests/` folder (fakes in `tests/fakes`, e2e moved to `tests/e2e`). Accepted the minor decisions after review. The AI skipped TDD in the schema commit and reported it; it then verified that the test fails without the index.

### Entry 003 — Progress synchronisation

- **Dates:** 2026-11-28 → 2026-11-28 · **Authors:** Andrea Torres · **Branches / PRs:** `feature/progress`
- **Task:** Implement progress sync per `gameId` (API-02, API-08): `GET` and `PUT /games/{gameId}/progress` behind JWT, the same merge rule as the game client, concurrency-safe storage, Swagger with bearer auth (API-06), test first.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-11-28: plan progress sync matching the client's `PlayerProgress` (contract, validation rules, registered games in configuration, max/OR merge, `GET`/`PUT` with the user id from the token, 401/400/404, one row per user and game plus a level records table, no lost concurrent syncs) and wait for approval.
  - 2026-11-28: approve the plan with the team's decisions (authorization aspect with the game's names, `SELECT ... FOR UPDATE`, copied domain, 400 on a mismatched body `gameId`) and carry on with every commit unless something fails.
- **Result obtained:**
  - A plan with the files per layer, the spec ids covered and three open decisions (where the JWT is checked, how to avoid lost updates, copying the domain or sharing a package).
  - Progress domain copied from the client, `IUseCase` and the authorization aspect, `ITokenVerifier`, configured game catalog, `player_progress` and `level_records` migration, transactional Drizzle repository, both use cases, controller, Swagger bearer scheme and README sections (progress decisions, AOP); 89 new unit and integration tests and 47 new e2e tests, in fourteen small commits.
- **Team modifications:**
  - Andrea Torres: reviewed the plan before any code and chose: authorization aspect over a NestJS guard, mirroring the game's `IUseCase` / `UseCaseDecorator` / `AuthorizationDecorator` names and structure; `SELECT ... FOR UPDATE` transaction keeping the merge rule only in the domain; copying the progress domain from the game citing its origin; `400` when the body `gameId` does not match the URL. Accepted the score and records limits after review.

### Entry 004 — Leaderboard

- **Dates:** 2026-11-29 → 2026-11-29 · **Authors:** Andrea Torres · **Branches / PRs:** `feature/leaderboard`
- **Task:** Implement the leaderboard per `gameId` and per level (API-03, API-08) behind JWT, matching the client's `ILeaderboardGateway`, with a second aspect (result cache), indexes for the ranking queries and Swagger (API-06), test first.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-11-29: plan `GET /games/{gameId}/leaderboard?level&limit` returning `{ rank, username, score }` (high score for endless games, per-level best score or sum of best scores for level-based ones, level support in the games configuration, no zero scores, limit 10 / max 100, a tie proposal, a generic 30 s caching decorator, indexes) and wait for approval.
  - 2026-11-29: approve every recommendation, leave Pact out and carry on with every commit unless something fails or needs a decision.
- **Result obtained:**
  - A plan with the files per layer, the spec ids covered and six decisions with a recommendation each (tie numbering, tie order, out-of-range limit, level total, cache invalidation, unknown level).
  - `hasLevels` in the games configuration, `rankScores` in the domain, `GetLeaderboardUseCase` with the `ILeaderboardQuery` port, the generic `CachingDecorator`, the indexes migration, the Drizzle query, the controller with Swagger and the README sections; 37 new unit and integration tests and 29 new e2e tests, in nine small commits.
- **Team modifications:**
  - Andrea Torres: reviewed the plan before any code and accepted its recommendations after review: competition ranking (1, 2, 2, 4), case-insensitive username tie-break instead of `updated_at`, `400` for a limit outside 1-100, level total computed in the query, 30 s TTL only, `[]` for an unknown level. Asked for the caching aspect on `GetLeaderboard` and for level support in the game configuration. Left Pact out of this task.

### Entry 005 — Level definitions

- **Dates:** 2026-11-29 → 2026-12-08 · **Authors:** Andrea Torres · **Branches / PRs:** `feature/levels` (#13), `feature/official-levels`
- **Task:** Implement the level definitions of the level-based games (API-04, API-05, API-08): one generic schema with a `gameId`-specific `data` section, public reads, create-or-replace restricted to admins through an aspect, a way to make a user admin and a development seed, with Swagger (API-06), test first.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-11-29: plan level definitions matching the game's `LevelDefinition` (`{ id, gameId, number, difficulty, data }`, `data` stored as JSONB and never interpreted, only games with `hasLevels`, public `GET` list and single level, admin-only `PUT` create-or-replace with 401/403, role rule outside the controller, a simple way to make someone admin, a development seed) and wait for approval.
  - 2026-11-29: approve the plan with a server-derived id, 201/200 on `PUT` and a `user:set-role` script that promotes and demotes, and carry on with every commit unless something fails.
  - 2026-11-29: before the pull request, fix the random timeout of the on-disk PGlite integration test in its own commit and run the full suite twice.
  - 2026-12-08: replace the example levels with the official ones of the game repository (15 Hexa Fit, 10 Hexa Sort; game fields as `data`, id still derived), propose an idempotent way to load them in production that deletes nothing, test the 25 and the `GET` data against the files, and show a plan first.
  - 2026-12-08: approve the plan with create-only loading plus `--overwrite`, keep the `hexa-fit-1` id, and carry on with every commit unless something fails.
- **Result obtained:**
  - A plan with the files per layer, the spec ids covered and three decisions with a recommendation each (who assigns the id, `PUT` status codes, promote-only or promote and demote).
  - `LevelDefinition` in the domain, `GetLevels`, `GetLevel` and `SaveLevel` use cases with the `ILevelRepository` port, the `RequireRoleDecorator` aspect, the `level_definitions` migration with an atomic upsert, the controller with Swagger, `ChangeUserRoleUseCase` with `npm run user:set-role`, `npm run db:seed` and the README sections; 70 new unit and integration tests and 30 new e2e tests, in nine small commits.
  - Measured the flaky test (~5 s alone, ~19 s under the full parallel suite, once over its 30 s limit) and raised its limit to 120 s in `test(persistence): give the on-disk pglite test room under parallel load`.
  - A plan for the official levels with two decisions and a recommendation each (create-only or overwrite in production, and the `hexa-fit-01` / `hexa-fit-1` id mismatch). Then the 25 files copied unchanged into `levels/`, a file reader, `npm run db:levels [--overwrite]` (compiled, idempotent, never deletes), unit, integration and e2e tests (the `GET` data is compared with the raw files), Swagger examples with the real `data` shape, the dev-only `db:seed` removed and the README updated, in eight small commits. A suite timeout under parallel load was found by the full run and fixed in its own commit.
- **Team modifications:**
  - Andrea Torres: Reviewed the plan before any code and chose: server-derived level id ${gameId}-${number} (agreed with the game team, which then dropped the id from the game domain), 201 on create and 200 on replace, and a set-role script that can promote and demote. Asked for the role rule outside the controller and for a development seed. Asked to fix the flaky database integration test before opening the PR.
  - Andrea Torres (official levels): Reviewed the plan before any code and chose: create-only loading with an explicit `--overwrite` flag, and keeping the API-derived id (`hexa-fit-1`) after checking that the client only uses the level id as a React key.

### Entry 006 — Render deployment

- **Dates:** 2026-12-09 → 2026-12-10 · **Authors:** Andrea Torres · **Branches / PRs:** `chore/render-deployment`, `chore/remove-nest-template`
- **Task:** Prepare the API for Render's free plan: a Blueprint with a free Node web service and a free Render Postgres, migrations and official levels before start, no development dependencies at runtime, a health check endpoint and README instructions to deploy and wake the API; a useful answer at the base URL in place of the NestJS template.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-12-09: plan a `render.yaml` (free web service and Postgres joined by `DATABASE_URL`, generated `JWT_SECRET`, `NODE_ENV=production`, no `CORS_ORIGINS`), run `db:migrate` and `db:levels` before start (pre-deploy if the free plan allows it), check the Postgres connection, SSL and dev dependencies, add `GET /health`, document deploying and waking the API, and wait for approval.
  - 2026-12-09: approve the plan with a `db:migrate:prod` script on drizzle-orm's migrator plus `npm prune --omit=dev`, `CORS_ORIGINS` left out and a `/health` that does not query the database, and carry on with every commit.
  - 2026-12-10: remove the NestJS template `AppController` and `AppService` and make `GET /` answer `{ name, docs: "/docs", health: "/health" }`, with an e2e test and Swagger docs, in small commits.
- **Result obtained:**
  - A plan backed by Render's docs: no pre-deploy command on free instances (so the steps go in the start command), `npm ci` skipping the devDependencies the build needs under `NODE_ENV=production`, `db:migrate` depending on drizzle-kit, no SSL on the internal URL, and the free plan limits; three decisions with a recommendation each.
  - `GET /health` with Swagger, `migrateDatabase` and `npm run db:migrate:prod`, `render.yaml` and the README "Deployment (Render)" section, with integration and e2e tests, in four small commits. The build and start commands were checked in a clean copy with `NODE_ENV=production` and pruned dependencies (migrations, 25 levels, `/health` answering `ok`); the PostgreSQL migration happy path is only verified on the first Render deploy.
  - The template controller and service removed, and `GET /` answering the API name and the `/docs` and `/health` paths, documented in Swagger and the README, with e2e tests written first, in four small commits.
- **Team modifications:**
  - Andrea Torres: Reviewed the plan before any code and chose: a production migration CLI with drizzle-orm's migrator plus `npm prune --omit=dev` (instead of keeping drizzle-kit at runtime), leaving `CORS_ORIGINS` out of the Blueprint, and a liveness-only `/health` that does not query the database.
  - Andrea Torres: Asked for the template controller and service to be removed and specified the body of `GET /` (`{ name, docs, health }`), with an e2e test and Swagger docs.

### Entry 007 — Clean testing architecture and rewrite of the test suite

- **Dates:** 2026-12-09 → 2026-12-09 · **Authors:** Matias Leon · **Branches / PRs:** `refactor/test-doubles-folder`, `test/domain-suites`, `test/application-suites`, `test/integration-suites`, `test/architecture-suites`, `test/trim-redundant-tests`, `test/contract-verification`, `docs/testing-architecture`
- **Task:** Bring the tests of the API to the test architecture already used in the game client (a Testing API and Object Mothers, tests kept in `tests/` apart from the code), keep fewer tests with none redundant, and write the provider side of the Pact contract with the game (SPEC section 8).
- **Tool:** Claude Code — Claude Fable 5.2
- **Prompts** (literal text in [`docs/ai-usage/prompts/matias-leon.md`](docs/ai-usage/prompts/matias-leon.md)):
  - 2026-12-09: do in the API what was done in the game: rewrite the tests and move them all to a separate test folder, following the same test architecture.
  - 2026-12-09: there are too many tests, more than the game has: remove the redundant and the least important ones.
  - 2026-12-09: write the verification of the Pact contract.
  - 2026-12-09: open several granular pull requests that can be merged into `develop` one by one.
- **Result obtained:**
  - 9 unit suites behind Testing APIs (4 of the domain, 5 of the application) with 3 Object Mothers, replacing the 22 spec files next to the code; the specs of `src/infrastructure/` and `src/main/` moved to `tests/integration/`, with every suite named after what it covers; the test doubles in `tests/support/doubles/`; two architecture suites (dependency rule, test separation); Jest looking only in `tests/`; `docs/TESTING.md` and `docs/TEST_PLAN.md`. The AI broke 42 rules of the domain and the application one at a time to see the unit suites fail: 40 were caught and 2 are equivalent.
  - From 429 test runs to 307: the rules of the domain repeated over HTTP, the table and index suites, most of the OpenAPI document checks, two argument parsers and the extra rows of the `it.each` tables were removed; each rule is now stated once, at the lowest level that can prove it.
  - `tests/contract/game-client.pact.spec.ts`: Pact replays the 14 interactions of the game's pact file against the real app over in-memory PGlite, with a handler per provider state. Breaking the provider in 6 ways failed the verification each time.
  - 8 stacked branches, one pull request each, to be merged in order.
- **Team modifications:**
  - Matias Leon: Asked for the same test architecture as the game client instead of a new design. Reviewed the first result, judged that the API could not have more tests than the game, and had the redundant and least important ones removed. Then asked for the provider verification of the contract, and for the work to be split into several small pull requests that merge into `develop` one by one.

### Entry 008 — Architecture diagrams

- **Dates:** 2026-12-10 → 2026-12-10 · **Authors:** Andrea Torres · **Branches / PRs:** `docs/architecture-diagrams`
- **Task:** Draw the two diagrams of statement section 4 for this API from the real code (DIA-01..DIA-03): the Clean Architecture layer diagram and the UML class diagram, as hand-written SVG that is both the README image and its editable source.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-12-10: create `docs/diagrams/clean-architecture.svg` (four concentric layers with their real components, ports on the borders, inward arrows, colour legend) and `docs/diagrams/class-diagram.svg` (layer per class, UML template generics, realizations, decorators, composition, pattern labels, a note with the composition in `src/main`), plus an `index.html`; read the code first and list what each diagram will show before drawing.
  - 2026-12-10: approve the list, leaving Strategy out, labelling `create`/`restore`/`empty` as "Static factory method" and drawing `RegisterUser` and `Login` with their real ports.
- **Result obtained:**
  - A list per diagram checked against `src/`, with six discrepancies from the request (`ScoreCriterion` is not a GoF Strategy, static factories are not GoF Factory Method, `RegisterUser`/`Login` do not implement `IUseCase`, the JWT library is `@nestjs/jwt`, `RootController` and the unwrapped CLI use cases were missing, and the DIA-03 "tool" wording).
  - `docs/diagrams/clean-architecture.svg`, `docs/diagrams/class-diagram.svg` and `docs/diagrams/index.html`, each rendered in a headless browser to check layout and text size, in three small commits. The README is left for another branch.
- **Team modifications:**
  - Andrea Torres: Specified both diagrams (components, generics, relations, patterns, composition note) and the format: hand-written SVG in `docs/diagrams/` plus an `index.html`. Reviewed the list of elements before any drawing and chose: leave Strategy out (the mandatory Strategy lives in the game engine), label `create`/`restore`/`empty` as "Static factory method" instead of GoF Factory Method, and draw `RegisterUser` and `Login` with their real ports `IRegisterUserUseCase` and `ILoginUseCase`.

### Entry 009 — README and licence

- **Dates:** 2026-12-11 → 2026-12-11 · **Authors:** Andrea Torres · **Branches / PRs:** `docs/readme-and-license`
- **Task:** Complete `README.md` with every section of statement section 6.1 (DOC-01..DOC-12), taken only from the code and the docs, and add the MIT licence.
- **Tool:** Claude Code — Claude Opus 5.5
- **Prompts** (literal text in [`docs/ai-usage/prompts/andrea-torres.md`](docs/ai-usage/prompts/andrea-torres.md)):
  - 2026-12-11: read the README, `CLAUDE.md`, the spec, the testing docs, `AI_USAGE.md`, `CONTRIBUTING.md`, `package.json`, the workflows and `src/`, then plan the README sections in a given order (badges, description with the Render URL, tech stack, architecture with the diagrams, generic design, patterns without Strategy, SOLID with real code, AOP, getting started, tests, API, AI usage, contributing, licence) plus an MIT `LICENSE`, inventing nothing; verify links and code examples, small commits, then `/open-pr`.
  - 2026-12-11: approve the plan: state that the API has no behavioural GoF pattern, verify the PGlite `user:set-role` note on a temporary folder before writing it, use the decorators as the LSP example, describe Singleton as the NestJS DI container's scope, and log this as entry 009.
- **Result obtained:**
  - A plan with the source of every section and five findings: no behavioural GoF pattern in the API (PAT-01), the PGlite note not documented anywhere, stale test counts (26 suites / 233 tests and 8 / 77 e2e), `package.json` already `UNLICENSED`, and the DOC-04 "Generic Engine" title.
  - The PGlite check on throwaway folders: with the API running, `user:set-role` reported success but the API kept the old role, and after a concurrent write the folder no longer opened (`PGlite failed to initialize properly`); a control run without the script survived a hard stop. The note in the README states only that.
  - `LICENSE`, `"license": "MIT"` in `package.json` and its lockfile, and the README rewritten in seven small commits; 54 relative links and anchors checked, every TypeScript snippet compared line by line with `src/`, and a stale test example in the README brought back in line with its suite. Two claims of the request were not written because they are false: `docs/EXTENSIBILITY.md` does not exist in the game repository (the README links its "Generic engine" section instead), and the game has Strategy and Observer but no State pattern.
- **Team modifications:**
  - Andrea Torres: Specified the README sections and their sources, the MIT licence and its holders. Reviewed the plan before any writing and chose: document honestly that the API has no behavioural GoF pattern (they live in the game engine); verify the PGlite note on a temporary folder before writing it; the decorators (Caching(GetLeaderboard)) as the LSP example; and the Singleton row as the NestJS DI container's singleton scope, not the classic static Singleton.

### Entry 010 — Domain cleanup: no shared folder and numbered colours

- **Dates:** 2026-12-13 · **Authors:** Matias Leon · **Branches / PRs:** `refactor/domain-cleanup`
- **Task:** Apply to the API two of the three domain rules set for both repositories: no `shared` folder in the domain, and colours named by number instead of by colour. The third, no `instanceof` on domain events, changes only UCAB-hexablock-game (its entry 021).
- **Tool:** Claude Code — Claude Fable 5.2
- **Prompts** (literal text in [`docs/ai-usage/prompts/matias-leon.md`](docs/ai-usage/prompts/matias-leon.md)):
  - 2026-12-13: three changes for the game and this repository: remove `domain/shared`; colours as `color1`, `color2`... with the presentation mapping them to hex; and an alternative to `instanceof`, above all on the domain events, laid out before changing anything.
  - 2026-12-13: commit and open the pull requests in both repositories.
- **Result obtained:**
  - `DomainError` at the root of the domain: it was the only file of `shared`, the four domain modules extend it and none owns it.
  - `color1` to `color8` in the ten Hexa Sort level files, the tests, the README example and the copy of the game client's Pact contract, with the same mapping as the game. The backend stores the colours as opaque level data, so no production code changed. The AI warned that the levels already stored must be loaded again with `npm run db:levels -- --overwrite` and that the app and the API must go out together.
  - The seven `instanceof` of the API are all on errors and were left: in a `catch` the value is `unknown`.
  - Two commits, each with lint, typecheck, the 233 tests and the 77 e2e tests passing.
- **Team modifications:** Matias Leon set the rules and accepted leaving the `instanceof` on errors as they are.

## Critical Evaluation

- **Approximate percentage of code written with AI assistance:** **137 of the 141 non-merge commits (97.2 %)** carry the `Co-Authored-By: Claude` trailer (96 with Claude Opus 5.5, 41 with Claude Fable 5.2), from 2026-11-12 to 2026-12-13, counted on `develop` at `983a25c`. Method: `git rev-list --no-merges --count HEAD` for the total, and the trailer searched in the body of each of those commits; the 27 merge commits are left out. The four commits without it are Andrea Torres' `Initial commit`, `Decide project stack and update commands`, `chore: scaffold nestjs app with clean architecture folders` and `ci: retrigger checks`. This measures commits made with AI assistance, not lines written by the AI. The team took the architecture decisions, reviewed every plan before any code and every pull request before merging, and tried the endpoints by hand in Swagger and from the app.
- **Cases where the AI produced incorrect or suboptimal results, and how they were detected and fixed:**
  - 2026-11-21: the first version of the `commit-msg` hook let an invalid commit through on Windows when the output of git was piped (`git commit ... | head`). The verification run exposed it; fixed in `fix(git): keep hooks failing when their output pipe is closed`.
  - 2026-11-28: in the users schema commit the AI wrote the table before its test, against the TDD rule. It reported the deviation itself; the test was then shown to fail by removing the `lower(username)` index from the migration and to pass once restored.
  - 2026-11-28: the first progress repository read, merged and wrote outside a transaction; the concurrency test written first failed with a duplicate key, and the row lock fixed it. A lint warning (spreading class instances in a test) slipped into one commit and was fixed in the next.
  - 2026-11-29: the first draft of `rankScores` copied the rank of the previous entry from the unranked list, so a third tied player would have got an invalid rank. The AI found it reviewing its own code before running the tests, rewrote the function and changed the tie test to three tied players so the case is covered.
  - 2026-11-29: in the levels branch the AI wrote the Swagger decorators together with the controller, so the OpenAPI checks (`test(api): check the levels openapi documentation`) were written afterwards and never seen failing, against the TDD rule. It reported the deviation itself.
  - 2026-11-29: the request to fix the flaky database test suggested a 30 s timeout, which that test already had. The AI checked the file before changing it, measured the test under the full suite and chose a limit with real headroom instead.
  - 2026-12-09: when the AI moved the tests of the API to the new test architecture it kept every existing test and added the new unit suites, so the same rules were tested up to four times (domain, use case, repository, HTTP) and the API ended with more tests than the game client: 429 runs. **Detected** by the team on reading the result, not by the AI. **Fixed** by removing what a lower level already stated, down to 307 runs, and by writing in `docs/TESTING.md` that each rule is stated once, at the lowest level that can prove it.
  - 2026-12-11: a Node script that moved README sections searched for `\n## AOP\n` in a file with CRLF line endings, found nothing and wrote an empty README. The AI saw it on the next check, restored the file from its last commit (nothing was lost) and redid the move with a script that normalises line endings and aborts when a marker is missing or the result shrinks.
  - 2026-12-13: for the domain cleanup the AI read the two numbers of `git rev-list --left-right --count` the wrong way round, took the branch it was on for one ahead of `develop` and made the changes on a base that was behind it (29 commits in the API, 5 in the game). **Detected** by the AI before committing, when it listed the open pull requests and found none. **Fixed** by saving the finished state in a ref, moving it onto the current `develop` and running every check again there before building the commits.
- **Team reflection on the impact of AI on productivity and code quality:** AI greatly sped up our implementation, our tests and our deployment. Reviewing and correcting its plans before approving them saved us from design errors. It also worked the other way: when our request for the diagrams called something a Strategy that was not one (`ScoreCriterion`), the AI pointed it out and we corrected it (Entry 008). The AI sometimes skipped TDD or produced more tests than we needed. It reported some of those cases itself; others we only found by reading its work. As a team we acted as the auditor of what the AI did. It was our builder, putting up our ideas; we were the architects and engineers who evaluated its performance and steered it in the right direction.
- **Known limitations:** see [Known Limitations](README.md#known-limitations) in the README.

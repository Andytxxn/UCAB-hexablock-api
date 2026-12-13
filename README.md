# HexaBlock Suite API

[![CI](https://github.com/Andytxxn/UCAB-hexablock-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Andytxxn/UCAB-hexablock-api/actions/workflows/ci.yml)
[![Unit tests](https://img.shields.io/badge/tests-unit-blue)](tests/unit)
[![Integration tests](https://img.shields.io/badge/tests-integration-blue)](tests/integration)
[![E2E tests](https://img.shields.io/badge/tests-e2e-blue)](tests/e2e)
[![Contract tests](https://img.shields.io/badge/tests-contract%20%28Pact%29-blue)](tests/contract)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

## Description

The backend of **HexaBlock Suite**, a mobile suite of four hexagonal puzzle games: Hexa Lines, Hexa
Fit, Hexa Sort and Hexa Merge. The game client lives in
[`UCAB-hexablock-game`](https://github.com/Andytxxn/UCAB-hexablock-game); this repository is its REST
API.

It gives the four games one shared backend:

- **Accounts:** registration and login with JWT access tokens.
- **Progress:** one progress entry per player and game, synchronised between the device and the server
  without losing anything.
- **Leaderboards:** per game, and per level for the level-based games (Hexa Fit, Hexa Sort).
- **Level definitions:** one generic level format for every variant, so levels can be added or changed
  without an app update.

Every endpoint is parameterised by `gameId`: no use case, endpoint or table is duplicated per game.
It is written in TypeScript with NestJS, Drizzle ORM over PostgreSQL (PGlite in development and tests),
argon2 and JWT, following Clean Architecture.

**Live API:** <https://hexablock-api-q763.onrender.com> · **Swagger UI:**
<https://hexablock-api-q763.onrender.com/docs>

> The API runs on Render's free plan, which puts it to sleep after 15 minutes without traffic. The
> first request after that takes about 50 seconds to a minute while it wakes up; open
> [`/health`](https://hexablock-api-q763.onrender.com/health) first and wait for `{"status":"ok"}`.

## Tech Stack

| Area | Technology |
| --- | --- |
| Language and runtime | TypeScript (strict), Node.js 24.20 (`.nvmrc`), npm |
| Framework | NestJS 12 (`@nestjs/core`, `@nestjs/platform-express`) |
| Persistence | PostgreSQL through `pg`, [PGlite](https://pglite.dev/) (embedded PostgreSQL) in development and tests, Drizzle ORM, drizzle-kit for migrations |
| Security | argon2 (argon2id password hashes), `@nestjs/jwt` (HS256 access tokens) |
| Validation | class-validator, class-transformer |
| API documentation | `@nestjs/swagger` (Swagger UI and OpenAPI) |
| Testing | Jest, ts-jest, supertest, `@nestjs/testing`, Pact (`@pact-foundation/pact`) |
| Code quality | oxlint (type-aware, with oxlint-tsgolint), Prettier |
| CI and deployment | GitHub Actions, Render (Blueprint in `render.yaml`) |

## Architecture

The API follows **Clean Architecture** in four rings, each one a folder of `src/`:

| Ring | Folder | What it holds |
| --- | --- | --- |
| Entities | [`src/domain/`](src/domain) | The business rules: `User`, `PlayerProgress` and its merge rule, `LevelDefinition`, the ranking (`rankScores`), value objects and domain errors |
| Use cases | [`src/application/`](src/application) | The use cases (`use-cases/`), their input ports (`ports/in/`), the output ports they need (`ports/out/`) and the aspects (`aspects/`) |
| Interface adapters | [`src/presentation/http/`](src/presentation/http), [`src/infrastructure/`](src/infrastructure) | HTTP controllers, DTOs and the error filter; the adapters of the output ports: Drizzle repositories, argon2, JWT, clock, id generator, level files |
| Frameworks and drivers | [`src/main/`](src/main) | The composition root: NestJS modules that bind every port to its adapter and wrap the use cases in their aspects, plus the CLI scripts |

- **Dependency rule:** a file imports only its own ring or an inner one. `src/domain/` and
  `src/application/` import no framework, database or HTTP library (no NestJS, Drizzle, `pg`, argon2,
  class-validator). [`tests/architecture/`](tests/architecture) scans the source files and fails the
  build when an import points outward.
- **Ports and adapters:** a use case depends only on interfaces of `src/application/ports/`. Input
  ports (`ports/in/`) are what the controllers call, all of them `IUseCase<TIn, TOut>`; output ports
  (`ports/out/`) are what the use cases need, such as `IProgressRepository`, `IGameCatalog`,
  `ITokenVerifier` or `IClock`. `src/infrastructure/` implements the output ports and
  `src/presentation/http/` drives the input ports.
- **Composition root:** [`src/main/`](src/main) is the only place that knows the concrete classes.
  Each module (`auth.module.ts`, `progress.module.ts`, `leaderboard.module.ts`, `levels.module.ts`,
  `games.module.ts`, `database.module.ts`) builds the adapters and the use cases with `useFactory` and
  applies the aspects. The CLI scripts in `src/main/cli/` are composition roots too.

![Clean Architecture layers](docs/diagrams/clean-architecture.svg)

The class diagram, with the layers, the ports and the patterns, is
[`docs/diagrams/class-diagram.svg`](docs/diagrams/class-diagram.svg) (open it to see it at full
size). [`docs/diagrams/index.html`](docs/diagrams/index.html) shows both diagrams on one page.

## Generic Design (Generic Engine)

The game engine lives in the client. The API's counterpart is that one set of generic use cases,
endpoints and tables serves every variant, with `gameId` as a parameter.

**`IUseCase<TIn, TOut>`**: every use case has the same input port, the same as in the game client
([`src/application/ports/in/use-case.ts`](src/application/ports/in/use-case.ts)):

```ts
export interface IUseCase<TIn, TOut> {
  execute(input: TIn): Promise<TOut>;
}
```

**`UseCaseDecorator<TIn, TOut, TInnerIn>`**: the base of every aspect
([`src/application/aspects/use-case-decorator.ts`](src/application/aspects/use-case-decorator.ts)).
It wraps any `IUseCase`, so one aspect serves every use case and every variant. `TInnerIn` lets an
aspect hand the inner use case a different input than it receives, and defaults to `TIn`:

```ts
export abstract class UseCaseDecorator<TIn, TOut, TInnerIn = TIn> implements IUseCase<TIn, TOut> {
  protected constructor(protected readonly inner: IUseCase<TInnerIn, TOut>) {}

  abstract execute(input: TIn): Promise<TOut>;
}
```

**`AuthenticatedRequest<TIn>` and `ActorRequest<TIn>`** wrap the input of any protected use case
([`authenticated-request.ts`](src/application/ports/in/authenticated-request.ts),
[`actor.ts`](src/application/ports/in/actor.ts)). A controller sends `{ accessToken, input }`;
`AuthorizationDecorator` verifies the token and hands the use case `{ actor, input }`, so the caller
always comes from a verified token and never from the request:

```ts
export interface AuthenticatedRequest<TIn> {
  readonly accessToken: string;
  readonly input: TIn;
}

export interface ActorRequest<TIn> {
  readonly actor: Actor;
  readonly input: TIn;
}
```

**One generic level format**
([`src/domain/levels/level-definition.ts`](src/domain/levels/level-definition.ts)): a common part
for every variant (`id`, `gameId`, `number`, `difficulty`) plus `data`, the section specific to each
`gameId`. `data` is any JSON object, stored in a `jsonb` column and returned unchanged; the game's
level Builder interprets it. A variant can change its `data` without a change in the API.

```json
{ "id": "hexa-sort-4", "gameId": "hexa-sort", "number": 4, "difficulty": "medium", "data": { "goals": 4 } }
```

**`REGISTERED_GAMES`** ([`src/main/games.ts`](src/main/games.ts)) lists the variants the API serves.
`hasLevels` is the only thing the use cases ask about a game; it decides whether the game has levels
and which score its leaderboards rank. No code branches on a `gameId`:

```ts
export const REGISTERED_GAMES: readonly GameConfig[] = [
  { id: 'hexa-lines', hasLevels: false },
  { id: 'hexa-fit', hasLevels: true },
  { id: 'hexa-sort', hasLevels: true },
  { id: 'hexa-merge', hasLevels: false },
];
```

**Adding a fifth variant** is one more line in that list: its progress, leaderboards and (when
`hasLevels` is true) levels then work through the existing use cases, endpoints and tables.

```ts
  { id: 'hexa-twist', hasLevels: true },
```

How the generic engine works on the client side is in the
[game repository's README](https://github.com/Andytxxn/UCAB-hexablock-game/tree/develop#generic-engine).

## Design Patterns

| Pattern | Category | Where | What it is for |
| --- | --- | --- | --- |
| Decorator | Structural (GoF) | [`UseCaseDecorator`](src/application/aspects/use-case-decorator.ts), [`AuthorizationDecorator`](src/application/aspects/authorization-decorator.ts), [`RequireRoleDecorator`](src/application/aspects/require-role-decorator.ts), [`CachingDecorator`](src/application/aspects/caching-decorator.ts) | Add authentication, role checks and caching to a use case at composition time, without changing the use case. Each aspect implements the same `IUseCase` as what it wraps (see [AOP](#aop)) |
| Adapter | Structural (GoF) | [`Argon2PasswordHasher`](src/infrastructure/security/argon2-password-hasher.ts), [`JwtTokenService`](src/infrastructure/security/jwt-token-service.ts), [`DrizzleProgressRepository`](src/infrastructure/persistence/drizzle-progress.repository.ts), [`ConfiguredGameCatalog`](src/infrastructure/games/configured-game-catalog.ts), [`SystemClock`](src/infrastructure/system/system-clock.ts) | Expose an external library (argon2, `@nestjs/jwt`, Drizzle, the system clock) or the configuration through a port of the application, so the use cases never see the library |
| Repository | Persistence pattern (not GoF) | Ports in [`src/application/ports/out/`](src/application/ports/out) (`IUserRepository`, `IProgressRepository`, `ILevelRepository`), implemented in [`src/infrastructure/persistence/`](src/infrastructure/persistence) | The use cases load and store domain objects (`User`, `PlayerProgress`, `LevelDefinition`) without knowing tables or SQL. Unit tests use in-memory fakes of the same ports |
| Static factory method | Creational | [`User.register` / `User.restore`](src/domain/user/user.ts), [`LevelDefinition.create`](src/domain/levels/level-definition.ts), [`PlayerProgress.create` / `PlayerProgress.empty`](src/domain/progress/player-progress.ts) | Private constructors: a domain object is built only through a named factory that validates it (`create`), states the intent (`register` always gives a `player`) or rebuilds a stored one (`restore`) |
| Composition Root and dependency injection | Architectural (not GoF) | [`src/main/`](src/main) (`*.module.ts` with `useFactory`, CLI scripts in `src/main/cli/`) | The one place that chooses the concrete adapters and wraps the use cases in their aspects. Everything else receives its dependencies through the constructor |
| Singleton | Creational | [`DatabaseModule`](src/main/database.module.ts) and every provider of `src/main/` | Singleton scope managed by the NestJS DI container, not the classic static Singleton: NestJS builds each provider once per application, so the API shares one database connection, one game catalog and one leaderboard cache |

Builder, the other creational pattern the statement proposes for levels, belongs to the game: the
API stores a level's `data` without interpreting it.

The API has no behavioural GoF pattern; the behavioural patterns (such as Strategy and Observer)
live in the game engine. See the
[game repository's README](https://github.com/Andytxxn/UCAB-hexablock-game).

## SOLID Principles

### Single Responsibility (SRP)

Each aspect has one reason to change. Checking the role is
[`RequireRoleDecorator`](src/application/aspects/require-role-decorator.ts), separate from verifying the
token ([`AuthorizationDecorator`](src/application/aspects/authorization-decorator.ts)) and from the use
case that saves the level, which contains neither:

```ts
// src/application/aspects/require-role-decorator.ts
execute({ actor, input }: ActorRequest<TIn>): Promise<TOut> {
  if (actor.role !== this.role) {
    return Promise.reject(new ForbiddenError());
  }
  return this.inner.execute(input);
}
```

### Open/Closed (OCP)

A new variant extends the API without modifying it: it is one more entry in
[`REGISTERED_GAMES`](src/main/games.ts), and no use case, controller or table changes. The same
holds for behaviour: the role check was added to saving a level by wrapping the use case in the
composition root, without editing `AuthorizationDecorator` or `SaveLevelUseCase`:

```ts
// src/main/levels.module.ts
new AuthorizationDecorator(
  new RequireRoleDecorator(new SaveLevelUseCase(games, levels), 'admin'),
  tokens,
),
```

### Liskov Substitution (LSP)

A decorator implements the same `IUseCase<TIn, TOut>` as the use case it wraps, so it can take its
place without the caller noticing. The leaderboard controller depends only on an `IUseCase`; the
composition root gives it `Authorization(Caching(GetLeaderboard))`, and `CachingDecorator` stands in
for `GetLeaderboardUseCase` with the same input and output:

```ts
// src/presentation/http/leaderboard/leaderboard.controller.ts
type ProtectedGetLeaderboard = IUseCase<
  AuthenticatedRequest<GetLeaderboardInput>,
  readonly LeaderboardEntry[]
>;

// src/main/leaderboard.module.ts
new AuthorizationDecorator(
  new CachingDecorator(new GetLeaderboardUseCase(games, leaderboard), clock, {
    keyOf: leaderboardKey,
    ttlMs: LEADERBOARD_CACHE_TTL_MS,
    maxEntries: LEADERBOARD_CACHE_MAX_ENTRIES,
  }),
  tokens,
),
```

### Interface Segregation (ISP)

Issuing and verifying tokens are two ports. `LoginUseCase` only issues tokens and the authorization
aspect only verifies them, so neither depends on a method it does not use, even though one adapter,
[`JwtTokenService`](src/infrastructure/security/jwt-token-service.ts), implements both:

```ts
// src/application/ports/out/token-service.port.ts
export interface ITokenService {
  issue(claims: TokenClaims): Promise<string>;
}

// src/application/ports/out/token-verifier.port.ts
export interface ITokenVerifier {
  verify(token: string): Promise<TokenClaims | null>;
}
```

### Dependency Inversion (DIP)

Use cases depend on ports, never on a database or a framework. `SyncProgressUseCase` receives an
`IGameCatalog` and an `IProgressRepository`; the composition root gives it the Drizzle adapter, and
the unit tests an in-memory fake:

```ts
// src/application/use-cases/sync-progress.use-case.ts
export class SyncProgressUseCase implements ISyncProgressUseCase {
  constructor(
    private readonly games: IGameCatalog,
    private readonly progress: IProgressRepository,
  ) {}
```

## AOP

Cross-cutting concerns are decorators over the use cases (Decorator pattern), with no AOP library.
Every use case implements the generic `IUseCase<TIn, TOut>`
([`src/application/ports/in/use-case.ts`](src/application/ports/in/use-case.ts)), and every aspect
extends `UseCaseDecorator` ([`src/application/aspects/use-case-decorator.ts`](src/application/aspects/use-case-decorator.ts)),
so an aspect wraps any use case, and so all four variants, without changes. The names match the game
client's.

The strategy rests on SOLID rather than on a library:

- **SRP:** each aspect handles one concern, and the use cases contain none: no token, role, cache or
  logging code in business code.
- **OCP:** an aspect is added by wrapping a use case in the composition root; neither the use case nor
  the other aspects are edited.
- **LSP:** an aspect is itself an `IUseCase<TIn, TOut>`, so the controller cannot tell a wrapped use
  case from a bare one (see [SOLID Principles](#liskov-substitution-lsp)).
- **DIP:** the aspects depend on ports (`ITokenVerifier`, `IClock`), so they are unit tested over a
  fake use case with fake ports.

| Aspect | Where | What it does |
| --- | --- | --- |
| Authorization | [`AuthorizationDecorator`](src/application/aspects/authorization-decorator.ts) | Verifies the access token through the `ITokenVerifier` port and runs the wrapped use case with the actor of that token; without a valid token it throws `NotAuthenticatedError` (`401`) and the use case does not run |
| Role authorization | [`RequireRoleDecorator`](src/application/aspects/require-role-decorator.ts) | Runs the wrapped use case only when the actor has the required role; otherwise it throws `ForbiddenError` (`403`) and the use case does not run. It hands the wrapped use case only the input, not the actor, so that use case does not depend on who called it |
| Result cache | [`CachingDecorator`](src/application/aspects/caching-decorator.ts) | Serves the result of the wrapped use case for a time to live, measured with the `IClock` port. Concurrent calls with the same key run the use case once, failures are never cached and at most `maxEntries` keys are kept. The key function says which inputs share a result |

The aspects are applied in the composition roots
([`src/main/progress.module.ts`](src/main/progress.module.ts),
[`src/main/leaderboard.module.ts`](src/main/leaderboard.module.ts),
[`src/main/levels.module.ts`](src/main/levels.module.ts)), so the use cases contain no
authentication, role or caching code and the controllers only pass the raw token on. The leaderboard is
`Authorization(Caching(GetLeaderboard))`: authorization is outermost, so a caller without a valid token
never reaches the cache. The cache key is the game, level and limit, without the caller, because every
player sees the same ranking; the time to live is 30 seconds. The cache lives in each API process.

Saving a level is `Authorization(RequireRole('admin', SaveLevel))`. Authorization is outermost: it
turns the token into an actor, so a caller without a valid token is a `401` before its role is looked
at, and a `player` is a `403` before the use case runs. The role aspect is separate from the token
aspect (each has one reason to change), and adding it changed neither `AuthorizationDecorator` nor
`SaveLevelUseCase`. Because `SaveLevelUseCase` never sees the actor, `npm run db:levels` runs it
directly, without the aspects. The level reads are public and run unwrapped.

## Getting Started

Prerequisites: Node.js 24.20 (see `.nvmrc`) and npm.

```sh
npm ci
cp .env.example .env      # then set JWT_SECRET
npm run start:dev         # http://localhost:3000, API docs at http://localhost:3000/docs
```

No database server is needed for development: without `DATABASE_URL` the API uses
[PGlite](https://pglite.dev/), an embedded PostgreSQL stored in `.data/pglite/` (git-ignored), and applies
the migrations itself on start-up. Delete that folder to start from an empty database.

### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `JWT_SECRET` | yes | — | Secret that signs the JWTs. The API refuses to start without it |
| `DATABASE_URL` | production | — | PostgreSQL connection string. When set, PGlite is not used |
| `PGLITE_DATA_DIR` | no | `./.data/pglite` | Folder of the development database when `DATABASE_URL` is not set |
| `PORT` | no | `3000` | HTTP port |
| `CORS_ORIGINS` | no | — | Comma-separated origins allowed to call the API from a browser, e.g. `http://localhost:8081` for the game's `npm run web`. They may send the `Authorization` header. Missing or empty: no cross-origin caller is allowed |

`.env` is read on start-up when present; deployments set real environment variables instead.

### Database migrations

The schema lives in `src/infrastructure/persistence/schema.ts` and the migrations in `drizzle/`.

```sh
npm run db:generate -- --name <change>   # after editing schema.ts: write a new migration
npm run db:migrate                       # apply migrations to DATABASE_URL (or the PGlite folder)
npm run db:migrate:prod                  # the same with production dependencies only (needs a build)
```

PostgreSQL is never migrated automatically by the API. Deployments run `npm run db:migrate:prod`
before starting it ([`src/main/cli/migrate.ts`](src/main/cli/migrate.ts)): it uses drizzle-orm's
migrator, so it still works after `npm prune --omit=dev` removed drizzle-kit.

### Official levels and admins

```sh
npm run build                                        # db:levels runs the compiled code
npm run db:levels                                    # add the official levels that are missing
npm run db:levels -- --overwrite                     # also replace existing ones with the files
npm run user:set-role -- ana@example.com admin       # promote a registered user to admin
npm run user:set-role -- ana@example.com player      # demote it back to player
```

Both use the same database settings as the API (`DATABASE_URL`, or the PGlite folder) and read `.env`.

- **`db:levels`** loads the official levels of [`levels/`](levels/README.md): the 15 of Hexa Fit and
  the 10 of Hexa Sort, copied unchanged from the game client's `assets/levels/`. It is meant for every
  environment, production included: run it in each deployment right after `npm run db:migrate`.
  - **Idempotent:** without flags it only creates the levels that are missing, so it never undoes a
    change an admin made with `PUT`; running it again changes nothing.
  - **`--overwrite`** also replaces the existing levels with the same numbers as the files: use it on
    purpose, after copying updated files from the game repository.
  - It never deletes levels: one an admin added with another number stays.
  - It runs `node dist/...`, so it needs no development dependencies, only a build.
  - It prints how many levels it created, replaced and found already present, and fails if a file is
    invalid ([`src/infrastructure/levels/level-files.ts`](src/infrastructure/levels/level-files.ts),
    [`src/main/levels/load-levels.ts`](src/main/levels/load-levels.ts)).
- **`user:set-role`** finds the user by email (case and surrounding spaces do not matter) and changes
  its role. The role travels inside the JWT, so the user must **log in again** to get a token with
  the new role; a token issued before keeps the old role until it expires. There is no HTTP endpoint
  for this: changing roles needs access to the database.

> **With PGlite, stop the API before running `user:set-role`.** A PGlite folder is meant for one
> process at a time. Tried on a throwaway folder with the API running: `user:set-role` reported
> success, but the running API kept its own copy and still issued tokens with the old role; after the
> API also wrote (a registration), the folder was corrupted and the API failed on its next start with
> `PGlite failed to initialize properly`. `db:levels` opens the database the same way, so stop the API
> for it too. With `DATABASE_URL` (PostgreSQL) this does not apply.

### Deployment (Render)

[`render.yaml`](render.yaml) is a [Render Blueprint](https://render.com/docs/blueprint-spec) for the
free plan: a Node web service `hexablock-api` and a Render Postgres database `hexablock-db`, both in
the `oregon` region so the API reaches the database through its internal URL.

#### Deploy

1. Push the branch to deploy (usually `main`) to GitHub.
2. In the [Render Dashboard](https://dashboard.render.com/), choose **New > Blueprint**, connect the
   repository, pick the branch and click **Apply**. Render creates the database and the web service.
3. Wait until the first deploy is **Live** and open `https://<service>.onrender.com/health`, which must
   answer `{"status":"ok"}`. Swagger UI is at `/docs`. Point the game at that URL.

Every later push to the branch deploys again. What the Blueprint sets up:

| Step | Command | Why |
| --- | --- | --- |
| Build | `npm ci --include=dev && npm run build && npm prune --omit=dev` | `NODE_ENV=production` makes npm skip devDependencies, but the build needs them. They are removed afterwards, so the running service has production dependencies only |
| Start | `npm run db:migrate:prod && npm run db:levels && npm run start:prod` | Free instances have no pre-deploy command, so migrations and official levels run before every start. Both are idempotent |
| Health check | `GET /health` | Render routes traffic to a new deploy only once it answers `200` |

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | Generated by Render on creation. Changing it logs every user out |
| `DATABASE_URL` | Internal connection string of `hexablock-db` |
| `PORT` | Set by Render |
| `CORS_ORIGINS` | Not set: the Android app does not need CORS. Add it in the dashboard only to call the API from a browser on another origin |

The internal connection needs no SSL. To reach the database from your own machine (for example
`npm run db:levels -- --overwrite` or `npm run user:set-role`), use the **External Database URL** from
the database page with `?sslmode=require` appended, as `DATABASE_URL` in `.env`: Render rejects external
connections without TLS.

#### Wake the API before using it

A free web service **spins down after 15 minutes without traffic**, and the next request wakes it,
which takes **about 50 seconds to a minute** (migrations and levels run again, quickly, since nothing is pending).
Before a demo or a play session:

1. Open `https://<service>.onrender.com/health` in a browser, or run
   `curl https://<service>.onrender.com/health`.
2. Wait until it answers `{"status":"ok"}`. Until then the app's requests may time out.
3. Use the app: the API stays awake while it gets requests at least every 15 minutes.

#### Free plan limits

- One free instance (0.1 CPU, 512 MB) and 750 instance hours per workspace and month; a spun-down
  service uses none.
- The free database has 1 GB, no backups, and **expires 30 days after it was created**, with 14 more
  days of grace before Render deletes it with all its data. Only one free database can exist per
  workspace. Upgrade it, or create a new one and redeploy, before that date.
- The service's local disk is not kept between deploys or restarts, which is why it always uses the
  database.

## Running Tests

No database server is needed: every suite runs over in-memory PGlite.

```sh
npm test              # unit, integration, contract and architecture suites
npm run test:e2e      # HTTP end-to-end suites (supertest over the real app)
npm run test:cov      # npm test with a coverage report in coverage/
npm run test:watch    # npm test again on every change
npm run lint          # oxlint, type-aware, over src/ and tests/
```

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs `npm run lint`, `npm test`,
`npm run test:e2e` and `npm run build` on every pull request into `develop` or `main`; a red step
blocks the merge.

Every test is under `tests/`; `src/` holds no test file and Jest looks only in `tests/`. How tests are
written is in [`docs/TESTING.md`](docs/TESTING.md), and every suite with its tests is in
[`docs/TEST_PLAN.md`](docs/TEST_PLAN.md). It is the same test architecture as the game client.

| Folder | What it holds | Command | Suites | Tests |
| --- | --- | --- | --- | --- |
| `tests/unit/domain/` | One suite per aggregate: the user account, a player's progress, the ranking, a level definition | `npm test` | 4 | 53 |
| `tests/unit/application/` | The use cases by business area (accounts, progress sync, leaderboards, levels) and the aspects | `npm test` | 5 | 75 |
| `tests/integration/` | The real adapters: repositories over in-memory PGlite, password hashing, access tokens, level files, settings | `npm test` | 14 | 82 |
| `tests/contract/` | Provider verification of the game client's Pact contract: its 14 interactions replayed against the real app | `npm test` | 1 | 1 |
| `tests/architecture/` | The dependency rule and the separation of tests, by scanning the source files | `npm test` | 2 | 22 |
| `tests/e2e/` | The HTTP endpoints of the real app over in-memory PGlite, with supertest: wiring, who may call, error responses, request validation, separation by game | `npm run test:e2e` | 8 | 77 |

Test counts are the runs Jest reports, `it.each` rows included.

A unit test is the specification of one business rule and has three levels:

- the **test** imports only its Testing API: no `expect`, no production code, no fake;
- the **Testing API** (`tests/support/api/`) has the `given…` / `when…` / `then…` methods, wires the real
  use case or aggregate once and holds the fakes;
- the **Object Mother** (`tests/support/mothers/`) gives valid users, progress and levels, built with the
  real factories.

```ts
it('should_store_the_merge_when_the_player_already_had_progress', async () => {
  // Arrange: the backend has more stars on level 1; the device has a better score and a level 2
  const progress = new ProgressSyncTestAPI().givenThePlayerHasStored('hexa-fit', {
    highScore: 0,
    records: [{ number: 1, stars: 3, bestScore: 100, completed: true }],
  });

  // Act
  await progress.whenThePlayerSyncs('hexa-fit', {
    highScore: 0,
    records: [
      { number: 1, stars: 1, bestScore: 900, completed: true },
      { number: 2, stars: 2, bestScore: 200, completed: false },
    ],
  });

  // Assert
  const merged = {
    highScore: 0,
    records: [
      { number: 1, stars: 3, bestScore: 900, completed: true },
      { number: 2, stars: 2, bestScore: 200, completed: false },
    ],
  };
  progress.thenTheAnswerIs('hexa-fit', merged);
  await progress.thenTheProgressStoredIs('hexa-fit', merged);
});
```

Each rule is stated once, at the lowest level that can prove it: a rule of the domain is not repeated over
HTTP. The fakes of the ports are hand-written and live in `tests/support/doubles/` (no mocking library). The
integration and end-to-end suites call the real adapters directly. `tests/architecture/` fails the build if
an import points outward, if a test is added under `src/`, or if a unit test stops going through its
Testing API.

**Contract** (TST-09). `tests/contract/game-client.pact.spec.ts` is the provider side of the
[Pact](https://docs.pact.io/) contract with the game client. The game generates one interaction per call it
makes (14: register, log in, sync progress, leaderboard, levels); its pact file is copied to
`tests/contract/pacts/`. The suite boots the real app on a local port over in-memory PGlite and lets Pact
replay every request and check each answer against what the game relies on, setting up the state each
interaction names through the API itself. It runs with `npm test`, so a change that breaks what the game
expects fails CI. When the game changes a call, copy its regenerated pact file here again.

## API

Interactive documentation (Swagger UI) is served at `/docs`, and the OpenAPI document at `/docs-json`.

### Root

`GET /` needs no token and answers `200 { "name": "HexaBlock Suite API", "docs": "/docs", "health": "/health" }`,
so opening the base URL shows where the documentation and the health check are.

### Health

`GET /health` needs no token and answers `200 { "status": "ok" }` while the API is running. It does
not query the database. Render uses it as the health check, and it is the URL to open to wake a
sleeping free instance (see [Deployment](#deployment-render)).

### Authentication

| Endpoint | Body | Success | Errors |
| --- | --- | --- | --- |
| `POST /auth/register` | `{ username, email, password }` | `201 { userId, username, token }` | `400 VALIDATION_ERROR`, `409 EMAIL_TAKEN`, `409 USERNAME_TAKEN` |
| `POST /auth/login` | `{ email, password }` | `200 { userId, username, token }` | `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` |

- **username:** 3 to 20 letters, digits or underscores. It keeps its case but is unique ignoring it.
- **email:** a valid address of at most 254 characters, stored trimmed and in lowercase, and unique.
- **password:** 8 to 128 characters, stored only as an argon2id hash.
- Registration always creates a `player`; a `role` sent by the client is ignored.
- Login answers an unknown email and a wrong password with the same `401`, so it does not reveal
  which emails are registered.
- The `token` is a JWT (HS256) that **expires after 7 days** and carries `userId`, `username` and
  `role`. There is no renewal yet: the client logs in again.

### Progress

Both endpoints need `Authorization: Bearer <token>`; in Swagger UI, paste the token in **Authorize**.
The player is always the owner of the token: no user id is read from the path or the body.

| Endpoint | Body | Success | Errors |
| --- | --- | --- | --- |
| `GET /games/{gameId}/progress` | — | `200` progress | `401 UNAUTHORIZED`, `404 GAME_NOT_FOUND` |
| `PUT /games/{gameId}/progress` | `{ gameId?, highScore, records }` | `200` merged progress | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `404 GAME_NOT_FOUND` |

```json
{
  "gameId": "hexa-fit",
  "highScore": 1500,
  "records": [{ "number": 1, "stars": 3, "bestScore": 1200, "completed": true }]
}
```

Team decisions (SPEC section 14):

- **Game ids:** `hexa-lines`, `hexa-fit`, `hexa-sort` and `hexa-merge`, lowercase kebab-case, listed in
  `src/main/games.ts` with `hasLevels` (true for Hexa Fit and Hexa Sort). A fifth variant is one more
  entry there: no use case, endpoint or table changes. Any other id answers `404 GAME_NOT_FOUND`.
- **Progress entry:** the same shape as the client's `PlayerProgress`, one per player and game.
  `highScore` is an integer `>= 0`; each record has a level `number >= 1`, `stars` from 0 to 3, a
  `bestScore >= 0` and `completed`; at most one record per level. Endless variants send `records: []`.
  Scores must fit in a 32-bit integer and a request carries at most 1000 records.
- **Sync rule:** `PUT` merges, it never overwrites. The result keeps the highest `highScore` and, per
  level, the highest `stars`, the highest `bestScore` and `completed` if either side completed it; a
  level present on one side only is kept. The rule is `PlayerProgress.merge`, copied from the client so
  both sides agree. It is commutative and idempotent and the empty progress is its identity, so
  repeating a sync, or syncing in any order, gives the same result.
- **`GET` with nothing stored** returns the empty progress (`highScore: 0`, `records: []`), not `404`.
- **`gameId` in the body** is optional; when present it must equal the path, or the answer is `400`.
- **Concurrent syncs** of the same player and game lose nothing: the repository locks the progress row
  (`SELECT ... FOR UPDATE`) inside a transaction, so the second sync merges into what the first stored.

Storage: `player_progress` holds one row per (`user_id`, `game_id`) and `level_records` one row per
level of that progress, so a per-level leaderboard is a plain query on `level_records`.

### Leaderboard

Needs `Authorization: Bearer <token>`, like progress. The response is the contract of the client's
`ILeaderboardGateway`: a list of `{ rank, username, score }`, highest score first.

| Endpoint | Success | Errors |
| --- | --- | --- |
| `GET /games/{gameId}/leaderboard?level={n}&limit={m}` | `200` entries | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `404 GAME_NOT_FOUND` |

```json
[
  { "rank": 1, "username": "bob", "score": 900 },
  { "rank": 2, "username": "ana", "score": 500 },
  { "rank": 2, "username": "Eve", "score": 500 },
  { "rank": 4, "username": "joe", "score": 100 }
]
```

Team decisions (SPEC section 14):

- **Which score is ranked** depends on `hasLevels` in `src/main/games.ts`, never on the game id:
  endless games (Hexa Lines, Hexa Merge) rank `highScore`, and `level` is a `400`. Level-based games
  (Hexa Fit, Hexa Sort) rank the `bestScore` of `level` or, without it, the sum of the player's
  `bestScore` over all levels.
- **Ties:** standard competition ranking (1, 2, 2, 4): tied players share a rank and the next ranks
  are skipped. Tied players are listed by username ignoring case. The rule is `rankScores`
  ([`src/domain/leaderboard/ranking.ts`](src/domain/leaderboard/ranking.ts)); the query orders the
  same way, with the `C` collation so the order does not depend on the database locale. The last
  update time is not a tie-breaker: it changes on every sync, even when the score does not.
- **Size:** `limit` is 10 by default and from 1 to 100; anything else is a `400`. There is no
  pagination. `level` must be an integer `>= 1`; a level nobody has a score on gives `[]`.
- **Who is listed:** players with a score above 0 in that ranking. Players without progress in the
  game, or with a score of 0, are left out.
- **Freshness:** results are cached for 30 seconds (see [AOP](#aop)), so a new score may take up to
  30 seconds to show.
- **Storage:** there is no leaderboard table. Each ranking is a query over `player_progress` and
  `level_records`
  ([`src/infrastructure/persistence/drizzle-leaderboard.query.ts`](src/infrastructure/persistence/drizzle-leaderboard.query.ts)),
  served by the indexes `player_progress (game_id, high_score desc)` and
  `level_records (game_id, level_number, best_score desc)`. The game total is summed at query time.

### Levels

The level definitions of the level-based games (Hexa Fit, Hexa Sort), so levels can be added without
an app update. Reading is public; saving needs the token of an **admin** (see
[Official levels and admins](#official-levels-and-admins)).

| Endpoint | Body | Success | Errors |
| --- | --- | --- | --- |
| `GET /games/{gameId}/levels` | — | `200` levels sorted by `number` | `404 GAME_NOT_FOUND` |
| `GET /games/{gameId}/levels/{number}` | — | `200` level | `400 VALIDATION_ERROR`, `404 GAME_NOT_FOUND`, `404 LEVEL_NOT_FOUND` |
| `PUT /games/{gameId}/levels/{number}` | `{ difficulty, data }` | `201` created / `200` replaced, with the level | `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 GAME_NOT_FOUND` |

```json
{
  "id": "hexa-sort-4",
  "gameId": "hexa-sort",
  "number": 4,
  "difficulty": "medium",
  "data": { "goals": 4, "colors": ["color1", "color6", "color4"] }
}
```

Team decisions (SPEC section 14):

- **Level schema (API-05):** one schema for every variant. The common part has the same fields as the
  client's `LevelDefinition`: `id`, `gameId`, `number` (integer `>= 1`) and `difficulty` (`easy`,
  `medium` or `hard`). `data` is the section specific to each `gameId`: any JSON object, stored as it
  is in a `jsonb` column and returned unchanged. The API does not interpret it; the game's level
  Builder does, so a variant can change its `data` without a change here.
- **Id:** derived by the server as `{gameId}-{number}` (`hexa-fit-3`), never sent by the client. An
  `id`, `gameId` or `number` in the body is ignored: the game and the number come from the path.
- **`PUT` replaces the whole level** (difficulty and data) or creates it, in one atomic upsert. It
  answers `201` when the level is new and `200` when it replaced one.
- **Who may save levels (API-04):** users with the role `admin`. A request without a valid token is a
  `401`, a `player` gets `403 FORBIDDEN`. The rule lives in the
  [role authorization aspect](#aop), not in the controller.
- **Games without levels:** an endless game (Hexa Lines, Hexa Merge) or an unknown id answers
  `404 GAME_NOT_FOUND` on every level endpoint; which games have levels is `hasLevels` in
  `src/main/games.ts`.
- **Official levels:** the files of [`levels/`](levels/README.md) are the source of the levels the
  game ships with. Every field of a file except `id`, `number` and `difficulty` is its `data`; the
  file's `id` (`hexa-fit-01`) is ignored and the API derives its own (`hexa-fit-1`). The client uses
  the id only as a list key and identifies levels by `number`, so the difference does not matter.
  `db:levels` adds the missing ones and touches existing ones only with `--overwrite`.
- **Storage:** one generic table, `level_definitions`, unique on (`game_id`, `number`), which also
  serves the list sorted by number. The request body is limited to 100 kB (the Express default).

### Error responses

Every error has the same body:

```json
{ "error": { "code": "EMAIL_TAKEN", "message": "email is already registered" } }
```

`code` is stable and meant for the client to branch on; `message` is human-readable and may change.
Unexpected failures answer `500` with code `INTERNAL_ERROR` and no internal details.

## AI Usage Documentation

The team uses **Claude Code** (Anthropic), with the models Claude Fable 5.2 and Claude Opus 5.5, as
an implementation and consultation tool. It has helped set up the repository harness (git hooks, CI,
prompt logging), write the specification and testing rules, implement the authentication, progress,
leaderboard and level modules test first, deploy to Render, rewrite the test suite with Pact
verification, and draw the architecture diagrams. Architecture, generics, patterns and principles
are team decisions: the AI proposes plans and options, and the team reviews them before any code is
written.

- [`AI_USAGE.md`](AI_USAGE.md): the tools and their role, one log entry per main use (task, prompts,
  result, team modifications) and the critical evaluation.
- [`docs/ai-usage/prompts/`](docs/ai-usage/prompts/): the raw prompt log of each team member, written
  automatically by a Claude Code hook and committed with every change.

## Known Limitations

What we know the API does not do well today, and how we would improve it:

- **The shape of a level's `data` is not validated per game.** The API accepts any JSON object in that
  field, so a level that is malformed for its game is stored and served, and is only rejected in the app,
  when it decodes it. *Improvement:* one validator per `gameId` in the API. It would be a Strategy, and the
  first behavioural GoF pattern of the API, which has none today.
- **The level files are copied in both repositories**: [`levels/`](levels/) here and `assets/levels/` in
  `UCAB-hexablock-game`. At run time the source is the API, and the app's copy is the offline fallback. A
  change to a level has to be made in both, and nothing warns us if we forget one. *Improvement:* a CI check
  that fails when the two copies differ.
- **The API runs on Render's free plan.** It goes to sleep after 15 minutes without traffic, so the next
  request has to wait for it to wake up, and the free database expires 30 days after it was created (see
  [Free plan limits](#free-plan-limits)). *Improvement:* a paid web service and database, which do not have
  these two limits.

## Contributing

The full guide is [`CONTRIBUTING.md`](CONTRIBUTING.md). The rules are enforced by local git hooks
(`.githooks/`), by Claude Code hooks (`.claude/`) and by CI.

**Branches.** `main` holds releases and `develop` is the integration branch; both are protected and
change only through pull requests.

```
<type>/<kebab-case-description>  →  develop  →  main
```

Working branches start from `develop`, with a type of `feature`, `fix`, `docs`, `chore`, `refactor`,
`test` or `ci` (for example `feature/leaderboard`). Only `develop` can be merged into `main`. In Claude
Code, `/start-task` creates the branch from an up-to-date `develop`.

**Commits.** [Conventional Commits](https://www.conventionalcommits.org), in English:
`type(scope): description`, lowercase start, no final period, at most 100 characters, one logical
change per commit.

```
feat(leaderboard): add get leaderboard use case
feat(auth): add role authorization aspect
test(levels): serve official level data unchanged over http
chore(license): add the mit license
```

These are real commits of this repository.

**Pull requests.**

1. Push the branch and open a pull request into `develop` (in Claude Code: `/open-pr`, which also
   drafts the `AI_USAGE.md` entry).
2. The title is a Conventional Commit subject; fill in the template checklist.
3. Two checks are required before merging: **`conventions`** (branch flow, PR title and every commit
   message, [`.github/workflows/conventions.yml`](.github/workflows/conventions.yml)) and **`ci`**
   (lint, tests, end-to-end tests and build, [`.github/workflows/ci.yml`](.github/workflows/ci.yml)).
4. `develop` is merged into `main` through a pull request titled `chore(release): <version>`.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Andrea Torres, Matias Leon, Isabella
Napolitano.


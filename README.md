# UCAB-hexablock-api

REST API of HexaBlock Suite: users, progress, scores and level definitions for the four variants
(Hexa Lines, Hexa Fit, Hexa Sort, Hexa Merge). The game client lives in `UCAB-hexablock-game`.

Built with TypeScript, NestJS, Drizzle ORM (PostgreSQL / PGlite), argon2 and JWT.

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

`.env` is read on start-up when present; deployments set real environment variables instead.

### Database migrations

The schema lives in `src/infrastructure/persistence/schema.ts` and the migrations in `drizzle/`.

```sh
npm run db:generate -- --name <change>   # after editing schema.ts: write a new migration
npm run db:migrate                       # apply migrations to DATABASE_URL (or the PGlite folder)
```

PostgreSQL is never migrated automatically: run `npm run db:migrate` as a deployment step.

## Running Tests

```sh
npm test            # unit and integration (in-memory PGlite)
npm run test:e2e    # HTTP end-to-end tests with supertest over in-memory PGlite
npm run lint
```

Unit tests sit next to the code (`src/**/*.spec.ts`); `tests/` holds the integration and e2e suites, the
hand-written fakes of the ports (`tests/fakes/`) and shared test helpers (`tests/support/`).

## API

Interactive documentation (Swagger UI) is served at `/docs`, and the OpenAPI document at `/docs-json`.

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
  `src/main/games.ts`. A fifth variant is one more id there: no use case, endpoint or table changes. Any
  other id answers `404 GAME_NOT_FOUND`.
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

### Error responses

Every error has the same body:

```json
{ "error": { "code": "EMAIL_TAKEN", "message": "email is already registered" } }
```

`code` is stable and meant for the client to branch on; `message` is human-readable and may change.
Unexpected failures answer `500` with code `INTERNAL_ERROR` and no internal details.

## AOP

Cross-cutting concerns are decorators over the use cases (Decorator pattern), with no AOP library.
Every use case implements the generic `IUseCase<TIn, TOut>`
([`src/application/ports/in/use-case.ts`](src/application/ports/in/use-case.ts)), and every aspect
extends `UseCaseDecorator` ([`src/application/aspects/use-case-decorator.ts`](src/application/aspects/use-case-decorator.ts)),
so an aspect wraps any use case, and so all four variants, without changes. The names match the game
client's.

| Aspect | Where | What it does |
| --- | --- | --- |
| Authorization | [`AuthorizationDecorator`](src/application/aspects/authorization-decorator.ts) | Verifies the access token through the `ITokenVerifier` port and runs the wrapped use case with the actor of that token; without a valid token it throws `NotAuthenticatedError` (`401`) and the use case does not run |

The aspects are applied in the composition root ([`src/main/progress.module.ts`](src/main/progress.module.ts)),
so the use cases contain no authentication code and the controllers only pass the raw token on.

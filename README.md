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

### Error responses

Every error has the same body:

```json
{ "error": { "code": "EMAIL_TAKEN", "message": "email is already registered" } }
```

`code` is stable and meant for the client to branch on; `message` is human-readable and may change.
Unexpected failures answer `500` with code `INTERNAL_ERROR` and no internal details.

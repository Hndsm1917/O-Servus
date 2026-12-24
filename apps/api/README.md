# @o-servus/api

NestJS 12 + Kysely + PostgreSQL. First wave: the **content API** (lexicon, units, exercises). Auth, users and progress come later. The responses are equal, as JSON values, to the static files the web app reads today (`apps/web/public/data`; key order may differ because of `jsonb`), so the frontend can switch source without changing types.

## Run locally

PostgreSQL 14+ (CI uses 17). From the repo root:

```bash
createdb o_servus_dev                 # once
cp .env.example .env                  # DATABASE_URL=postgres://localhost:5432/o_servus_dev
pnpm install
pnpm db:migrate                       # builds, then applies migrations
pnpm db:seed                          # lexicon + units + exercises from apps/web/public/data
pnpm api:start                        # watch mode, http://localhost:3000
```

- Health: `GET /api/health` - OpenAPI UI: `/api/docs` (JSON: `/api/docs-json`)
- Production-like: `pnpm build:api && DATABASE_URL=... node apps/api/dist/main.js`

The api reads `.env` from the repo root via `node --env-file-if-exists=../../.env`; real environment variables win. Values are never printed.

### Environment

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_URL` | required | `postgres://user:pass@host:5432/db`; startup fails with a readable message if missing or malformed |
| `PORT` | 3000 | |
| `CORS_ORIGINS` | empty (CORS off) | comma-separated browser origins |
| `DB_CONNECTION_TIMEOUT_MS` | 5000 | wait for a DB connection before failing fast (503) |
| `CONTENT_DATA_DIR` | `apps/web/public/data` | directory the seed reads and the export writes (also: `node dist/seed/cli.js <dir>`, `node dist/admin/export.cli.js <dir>`) |
| `ADMIN_ENABLED` | `false` | `true` adds `/api/admin`; the API then listens on `127.0.0.1` only and refuses to start with `NODE_ENV=production`, because there is no login yet |
| `ADMIN_ORIGIN` | `http://localhost:4300` | the only page allowed to call `/api/admin` |

## Endpoints

| Route | Response |
|---|---|
| `GET /api/health` | 200 `{status:'ok',db:'up'}`; 503 `{status:'error',db:'down'}` |
| `GET /api/lexicon?locale=` | `LexiconResponse` = `lexicon.json` |
| `GET /api/units` | `Unit[]` = `units.json`, file order |
| `GET /api/units/:unitId/exercises` | `Exercise[]` = `exercises/<unitId>.json`; 404 for an unknown unit **and** for a unit without exercises (the web unit page shows "coming soon" on 404); 400 for a malformed id |

### Admin (`/api/admin`, off by default)

Words are written here and reach the site as a **release**; the design is in [`docs/admin-design.md`](../../docs/admin-design.md).

| Route | |
|---|---|
| `GET /lexemes`, `GET /lexemes/:id` | every word as the editor sees it: draft on top of the ready word, plus `issues` (errors and gaps) |
| `POST /lexemes` | new word as a draft, may be incomplete |
| `PUT /lexemes/:id/draft` | save; `version` is the one that was read with the word, 409 if anything happened to the word since |
| `DELETE /lexemes/:id/draft?version=` | drop the draft; a word that was never ready disappears |
| `POST /lexemes/:id/ready` | the draft moves into the word tables; 422 with `issues` while the word has errors |
| `GET /releases`, `GET /releases/preview`, `POST /releases` | past releases, what the next one would change, publish |

- **`version` counts every change of a word** (save, ready, drop) and never starts over; 0 means nobody has changed it. So a tab that was left open cannot overwrite newer work, even when the draft it knew has become the ready word (`lexeme_versions`).
- **Learners see releases only.** `/api/lexicon` and `/api/units` answer from the current release and not from the tables, so a word that is ready waits for the next one. The first change in the admin keeps the seeded course as the release "Before the first edit"; until then the tables are the content.
- **Texts are cleaned on the way in** (`admin.schemas.ts`): one Unicode form, plain spaces, no invisible characters. Otherwise a pasted word would look like an existing one and still count as new.
- `pnpm content:export` writes the current release into `lexicon.json` and `units.json`; the static site gets it with the next commit and deploy.
- **The rules for a complete word** are in one file, `src/admin/lexeme-rules.ts`. `scripts/validate-data.mjs` loads the same file, so it may import types only.
- **The seed steps aside.** It deletes what the files do not have, so after the first change in the admin (marker `content.editedAt` in `content_meta`) it refuses to run. `db:reset` and `db:migrate:down` refuse too, unless called with `--force` (`database/commands.ts`). The export saves the current release only: drafts and ready words that are not published stay in the database.
- **Without a login** the protection is: off by default, this computer only, a check of `Origin` and `Host` against other pages in the same browser (`admin-access.guard.ts`), not in production.

`locale` is a **hint**. The web app sends its UI language (`en`/`de`) while content exists in one language. If translations exist for the value they are used (a lexeme without one falls back to the content locale); otherwise the content locale is served with 200 and `body.locale` says which one. Only a syntactically invalid value (not `/^[a-z]{2}(-[A-Z]{2})?$/`) is a 400, because the web client falls back to static files only on network errors / 5xx, never on 4xx. `userLevel` comes from the seed source (`content_meta`) until users exist.

All content endpoints (lexicon, units, exercises) answer 503 "content not loaded" on a migrated-but-unseeded database, never an empty 200 (a seeded course without content is loaded, so it answers with empty lists; checked inside the same read-only snapshot the endpoint reads from); `/api/health` stays 200 because the database itself is up. Lexicon, units and exercises are each read in one read-only REPEATABLE READ transaction, so a concurrent seed cannot produce a mixed body.

Database trouble (connection errors, SQLSTATE 3D000/28P01/57P01/57P03/53300, class 08)  maps to 503 (never a hang: the pg pool has a connection timeout), so clients can fall back.

## Scripts (in `apps/api`; root has `db:migrate`, `db:migrate:down`, `db:reset`, `db:seed`, `api:start`, `build:api`, `test:e2e`)

| Script | |
|---|---|
| `build` | swc -> `dist/` |
| `start` / `start:dev` | run `dist/main.js` / build + watch |
| `typecheck`, `lint` | tsc, ESLint (`no-explicit-any` = error) |
| `test` | unit tests, no database |
| `test:e2e` | HTTP + DB tests against `DATABASE_URL`: migrate -> seed a small course from `test/fixtures/data` -> endpoints equal its JSON, 404/400, idempotent seed, migrate down/up |
| `db:migrate` / `db:migrate:down` / `db:reset` | latest / one step back / down to zero then latest (dev only); the last two need `--force` when there is work from the admin |
| `db:seed` | idempotent, one transaction; refuses once words were edited in the admin |
| `content:export` | the current release -> `lexicon.json`, `units.json` |
| `db:codegen` | regenerate `src/database/db.generated.ts` (commit it) |

`test:e2e` rolls **every migration back**. It refuses to run unless the database name contains `test` (or `CI=true` / `E2E_ALLOW_ANY_DB=1`):

```bash
createdb o_servus_test
DATABASE_URL=postgres:///o_servus_test pnpm test:e2e
```

## Architecture

```
src/
  main.ts, app.module.ts, app.setup.ts   bootstrap; setup shared with e2e (prefix, CORS, Swagger, filter)
  config/        zod-validated env, fail fast
  database/      Kysely<DB> provider (pg Pool, destroyed on shutdown), Migrator, migrations/, db.generated.ts
  health/ lexicon/ units/                one module each: thin controller -> (service) -> repository + pure mapper
  admin/         drafts, releases, export; loaded only with ADMIN_ENABLED
  common/        parameter pipes, 503 filter
  seed/          source reader + SeedRepository + CLI
test/            e2e
```

- **SQL only in repositories** (and the seed repository). Controllers validate with pipes and delegate. Row to model conversion lives in pure `*.mapper.ts` files with unit tests.
- **Migrations**: `src/database/migrations/NNNN_name.ts` exporting `up`/`down`, registered in `migrations/index.ts` (explicit list, works from `src` and `dist`). Applied by a script, never at app start.
- **Schema** follows `docs/lexicon-data-model.md` section 2 plus `units`, `unit_lexemes`, `exercises`, `content_meta`. The unit/lexeme relation lives in ONE table, `unit_lexemes(unit_id, lexeme_id, position)` keyed by `units.id`: `Unit.wordIds` is read by position, `Lexeme.dayIds` by joining `units.day` (so renumbering a day touches one row; the seed checks that lexicon.json `dayIds` agree with units.json `wordIds`). `lexeme_units` from the data-model doc is therefore not a table. `units.day` is a DEFERRABLE unique constraint and the seed vacates changed lexeme headwords first, so swaps and renumbering work in one transaction. Deviations: ids are `text` (content may bring ids of its own), enums are `CHECK` constraints, `position` columns keep file order, `owner_user_id` waits for the users migration. Exercises store `payload jsonb` (everything except id/type) + `type` + `position`; unit theory is `jsonb`.
- **Seed** upserts only rows that really differ (`IS DISTINCT FROM`), deletes rows that vanished from the files, in one transaction. Re-running writes nothing (the e2e test checks row versions via `xmin`).
- Seed internals: when a lexeme's headword or part of speech changes, the seed first parks the row under a throw-away headword (`~vacated~<id>`, part of speech NULL) inside the same transaction so swaps do not trip the unique index. It is always overwritten before commit; `validate:data` (scripts/) never sees it because it reads the JSON files, not the database.
- Validation runs before the content-loaded check: malformed input is 400 even on an unseeded or unreachable database; well-formed requests on an unseeded database get 503.
- Runtime code only does `import type` from `@o-servus/shared`, so the compiled server does not depend on its TS sources.

## Backlog

- Rate limiting (e.g. `@nestjs/throttler`) before the API is exposed publicly.

## Decisions

- **Build with swc, typecheck with tsc.** Nest 12 packages are ESM-only and need `emitDecoratorMetadata`; swc compiles per file (no cross-package program, so `dist/` has no shared sources) and the same compiler runs the tests (unplugin-swc). `@swc/core` is pinned to 1.16.0: 1.16.32 fails to load on macOS 13 (missing `___unw_add_dynamic_eh_frame_section`).
- **Kysely over an ORM**, **zod** for env validation, no class-validator (pipes are enough for two parameters).
- Kysely 0.29 keeps `Migrator` in the `kysely/migration` entry point.

## Docker

`apps/api/Dockerfile` (context = repo root) and `docker-compose.yml` (postgres:17-alpine + api, healthchecks, named volume). The image does not migrate on start; run the one-off command:

```bash
docker run --rm --network host -e DATABASE_URL=... --entrypoint sh <image> -c "node dist/database/cli.js up"
docker run ... --entrypoint sh <image> -c "node dist/seed/cli.js"
```

The runtime image (node:22-alpine) has `sh`; `pnpm` is not installed there. These files were not built locally (no Docker on the dev machine).

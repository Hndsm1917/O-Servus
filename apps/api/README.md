# @o-servus/api

The content API of O-Servus: NestJS 12, Kysely, PostgreSQL. It serves lexicon, units and exercises and carries the content admin. There are no accounts yet, and the API is not deployed. The site reads static files by default; the responses here equal those files as JSON values, so the source can be switched without changing a type.

## Run locally

PostgreSQL 14 or newer. From the repository root:

```bash
createdb o_servus_dev        # once
cp -n .env.example .env      # keeps an existing .env; it needs DATABASE_URL
pnpm install
pnpm db:migrate              # builds, then applies the migrations
pnpm db:seed                 # content from apps/web/public/data
pnpm api:start               # watch mode, http://localhost:3000
```

- OpenAPI: `/api/docs`, as JSON `/api/docs-json`
- Like in production: `pnpm build:api && DATABASE_URL=... node apps/api/dist/main.js`

### Environment

The API reads `.env` from the repository root. Real environment variables win. Values are never printed.

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_URL` | required | `postgres://user:pass@host:5432/db`; without it the start fails with a readable message |
| `PORT` | `3000` | |
| `CORS_ORIGINS` | empty, CORS off | browser origins, separated by commas |
| `DB_CONNECTION_TIMEOUT_MS` | `5000` | wait for a connection before answering 503 |
| `CONTENT_DATA_DIR` | `apps/web/public/data` | directory the seed reads and the export writes |
| `ADMIN_ENABLED` | `false` | `true` adds `/api/admin`. The API then listens on `127.0.0.1` only and refuses to start with `NODE_ENV=production`, because there is no login |
| `ADMIN_ORIGIN` | `http://localhost:4300` | the only page that may call `/api/admin` |

## Endpoints

| Route | Response |
|---|---|
| `GET /api/health` | 200 `{status:'ok',db:'up'}` or 503 `{status:'error',db:'down'}` |
| `GET /api/lexicon?locale=` | `LexiconResponse`, like `lexicon.json` |
| `GET /api/units` | `Unit[]`, like `units.json` |
| `GET /api/units/:unitId/exercises` | `Exercise[]`, like `exercises/<unitId>.json` |

| Status | When |
|---|---|
| 400 | malformed id or `locale`, even if the database is down |
| 404 | unknown unit, or a unit without exercises; the site then shows "coming soon" |
| 503 | database unreachable, or migrated but not seeded. Never an empty 200 and never a hang. The site falls back to its static files |

- **`locale` is a hint.** It works only while there is no release: translations for it are used if the tables have them. A release has one language and is returned as it is. The first edit in the admin creates a release. `body.locale` names the language of the answer.
- **`userLevel`** comes from the seed (`content_meta`) until there are users.
- **One snapshot.** Each answer is read in one read-only REPEATABLE READ transaction, so a parallel seed cannot mix its data.

### Admin

`/api/admin` is off by default. Words are written here and reach the site as a **release**. The design is in [`docs/admin-design.md`](../../docs/admin-design.md).

| Route | Does |
|---|---|
| `GET /lexemes`, `GET /lexemes/:id` | words as the editor sees them: the draft on top of the ready word, with `issues` |
| `POST /lexemes` | new word as a draft, may be incomplete |
| `PUT /lexemes/:id/draft` | save; 409 if the word changed since `version` was read |
| `DELETE /lexemes/:id/draft?version=` | drop the draft; a word that was never ready disappears |
| `POST /lexemes/:id/ready` | move the draft into the word tables; 422 with `issues` while the word has errors |
| `GET /releases`, `GET /releases/preview`, `POST /releases` | past releases, what the next one would change, publish |

- **`version`** counts every change of a word (save, ready, drop) and never starts over; 0 means that nobody has changed it. A tab that was left open therefore cannot overwrite newer work.
- **Learners see releases only.** A word that is ready waits for the next release. The first change stores the seeded course as the release "Before the first edit"; until then the tables are the content.
- **Texts are cleaned on the way in** (`admin.schemas.ts`): one Unicode form, plain spaces, no invisible characters. Otherwise a pasted copy of a word would count as new.
- **Without a login** the protection is: off by default, this computer only, a check of `Origin` and `Host` (`admin-access.guard.ts`), not in production.

## Scripts

In the root `package.json` most of them have the same name; `api:start` and `build:api` are the exceptions.

| Script | Does |
|---|---|
| `build` | compiles with swc into `dist/` |
| `start`, `start:dev` | runs `dist/main.js`; builds and watches |
| `typecheck`, `lint` | `tsc`, ESLint |
| `test` | unit tests, no database |
| `test:e2e` | migrations, seed and endpoints against `DATABASE_URL`, with a small course from `test/fixtures/data` |
| `db:migrate`, `db:migrate:down`, `db:reset` | to the latest version, one step back, down to zero and up again |
| `db:seed` | loads the JSON files; idempotent |
| `content:export` | writes the current release into `lexicon.json` and `units.json` |
| `db:codegen` | regenerates `src/database/db.generated.ts`, which is committed |

**Protection of the editor's work.** The seed deletes what the files do not have. After the first change in the admin it therefore refuses to run, and `db:migrate:down` and `db:reset` ask for `--force`. The export saves the current release only: drafts and unpublished words stay in the database.

**`test:e2e` rolls back every migration.** It refuses to run unless the database has `test` in its name (or `CI=true` or `E2E_ALLOW_ANY_DB=1` is set):

```bash
createdb o_servus_test
DATABASE_URL=postgres:///o_servus_test pnpm test:e2e
```

## Structure

```
src/
  main.ts, app.module.ts, app.setup.ts   start; the setup is shared with the e2e tests
  config/                                environment, validated with zod
  database/                              Kysely provider, migrations, snapshot, generated types
  health/ lexicon/ units/                controller, (service), repository, mapper
  admin/                                 drafts, rules, releases, export; loaded with ADMIN_ENABLED
  common/                                pipes, 503 filter, OpenAPI schemas
  seed/                                  reader, repository, command
test/                                    e2e tests and fixtures
```

The schema is described in the [lexicon data model](../../docs/lexicon-data-model.md), the coding rules in [`backend.md`](../../.claude/rules/backend.md).

- **Build with swc, types with `tsc`.** Nest needs `emitDecoratorMetadata`. swc compiles file by file, so `dist/` contains no sources of other packages, and the same compiler runs the tests. `@swc/core` is pinned to 1.16.0, because 1.16.32 does not load on macOS 13.
- **Seed.** It writes only rows that differ and deletes rows that are gone, in one transaction. A renamed word is first parked under a temporary headword, so that two words can swap names without breaking the unique index. `units.day` is a deferrable constraint for the same reason.
- **Migrator.** Kysely 0.29 exports it from `kysely/migration`.

## Docker

`Dockerfile` (context: repository root) and [`docker-compose.yml`](../../docker-compose.yml) start PostgreSQL 17 and the API. The image does not migrate when it starts. The commands and the list of what is missing for a public deployment are in [`docs/deployment.md`](../../docs/deployment.md).

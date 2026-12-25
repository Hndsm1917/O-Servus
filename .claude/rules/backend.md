---
description: Backend rules for apps/api (NestJS, Kysely, PostgreSQL)
paths: ["apps/api/**"]
trigger: always_on
---

# Backend rules (`apps/api`)

NestJS 12 (ESM, built with swc), Kysely with `pg`, PostgreSQL, zod for the environment, Vitest. Endpoints and scripts are in the [API README](../../apps/api/README.md).

## Structure

- One module per feature: thin controller, service if needed, repository, pure `*.mapper.ts`.
- Dependency injection goes through the **constructor with `private readonly`**. The rule "only `inject()`" is for the Angular apps.
- `any` is forbidden (`no-explicit-any` is an error).
- From `@o-servus/shared` only `import type`: the compiled server does not depend on the TypeScript sources of the package.

## SQL and database

- SQL lives in repositories, `seed/seed.repository.ts`, `database/` (`snapshot.ts`, `content-writer.ts`, `content-lock.ts`, `commands.ts`) and migrations. Nowhere else.
- Migrations are `src/database/migrations/NNNN_name.ts` with `up` **and a working `down`**, registered in `migrations/index.ts`. They run through `pnpm db:migrate`, `db:migrate:down` and `db:reset`, never when the app starts and never by hand in `psql`.
- Row types are generated: `pnpm --filter @o-servus/api db:codegen` writes `db.generated.ts`, which is committed.
- Use nothing newer than PostgreSQL 14. CI runs 17.
- Content is read in one read-only snapshot (REPEATABLE READ), so a parallel seed cannot mix the data of an answer.

## Content and the admin

- The seed is idempotent and runs in one transaction. After the first edit in the admin it refuses to run, because the database is the source from then on. Do not work around this.
- Edits go only through `AdminService.change` and `AdminRepository.change`: they share a lock with the seed, set the marker "content was edited" and store the original course as a release on the first edit.
- Every change of a word raises its `version`. The number never starts over, otherwise an old tab could erase newer work.
- Learners see the current release (`content_releases`). Drafts and word tables are never served to them.
- The rules for a complete word are in `admin/lexeme-rules.ts` only. `scripts/validate-data.mjs` and the admin app load the same file, so it has nothing but `import type`.

## Configuration and secrets

- `ADMIN_ENABLED=true` turns on `/api/admin`. There is no login, so the API then listens on `127.0.0.1` only and does not start in production. Do not relax this before a login exists.
- The environment is validated at startup (`src/config/app-config.ts`). An error gives a readable message and stops the app. Values are not logged.
- Secrets come from the environment or `.env`. `.env.example` has local values without secrets. `docker-compose.yml` takes the password from `POSTGRES_PASSWORD` with a local default.

## Errors

- Every request parameter is validated: malformed input is 400, an unknown id is 404, neither is 500.
- An unreachable database is 503 (`common/unavailable.filter.ts`). Content that is not loaded is 503 too (`isContentLoaded` in `database/snapshot.ts`), never an empty 200.
- Responses are described in OpenAPI (`/api/docs`). Change `common/openapi-schemas.ts` together with a response.

## Tests

- `pnpm --filter @o-servus/api test`: unit tests without a database, part of `pnpm test`.
- `pnpm test:e2e`: HTTP and database. The suite **rolls back every migration** and therefore refuses a database without `test` in its name, unless `CI=true` or `E2E_ALLOW_ANY_DB=1` is set. Do not remove this protection.
- The suite has a small course of its own in `apps/api/test/fixtures/data`, so changes to the real content do not break it.

## Before the commit

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build:api
DATABASE_URL=postgres:///o_servus_test pnpm test:e2e   # after changes to the database or endpoints
```

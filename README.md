# O-Servus

[![CI](https://github.com/Hndsm1917/O-Servus/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Hndsm1917/O-Servus/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

O-Servus (Austrian German for a casual "hello / goodbye") is a study companion for the Austrian German exams (ÖIF / ÖSD). It teaches Austrian usage rather than only "textbook" German, and is built around a course organised day by day (theory, vocabulary and six kinds of exercises), a vocabulary trainer, a CEFR-gated lexicon and an A1–C1 roadmap. The first course, written for Russian speakers, has been taken out; a new one in English is entered through an admin app that is being built ([design, in Russian](./docs/admin-design.md)). By default it is a static Angular app (JSON files and `localStorage`); a NestJS + PostgreSQL content API in `apps/api` can serve the same content instead, and is not deployed anywhere yet. The repository doubles as a showcase of a multi-agent development workflow, described in [`docs/ai-workflow.md`](./docs/ai-workflow.md).

**Live demo:** <https://hndsm1917.github.io/O-Servus/> (deployed from `main`).

## Screenshots

Taken with the previous course, as released in `v0.2.0`.

| | |
|---|---|
| ![Landing page](./docs/assets/screenshots/landing.png) <br> *Landing page* | ![A course day with exercises](./docs/assets/screenshots/unit-day.png) <br> *A course day (unit) with exercises* |
| ![Word trainer](./docs/assets/screenshots/trainer.png) <br> *Word trainer* | ![A1–C1 roadmap](./docs/assets/screenshots/roadmap.png) <br> *A1–C1 roadmap* |

## Features

### Implemented

- **Landing page** (English, German) that shows rather than tells: a three-phrase quiz in the first screen, illustrated Austrian and German word pairs and a clickable trail from A1 to C1. The theme (light, dark, high contrast) follows the system and is switched in the learning area.
- **Lexicon** with CEFR level gating (words above your level stay locked).
- **Word trainer** with translation, gender (der/die/das) and plural modes; decks by course day, level or playlist; your own playlists with custom words.
- **Course days** (`/learning/units`, `/learning/units/:day`) with 6 exercise types: transform, gap-fill, multiple-choice, speaking and free-production (self-check against a checklist), and word-drill. Per-day progress, day summary and a "reset day" button.
- **A1–C1 roadmap** with topics and exams per level.
- **i18n** (English, German) via a typed dictionary.
- **Accessibility:** skip link, `lang="de"` on German text, `aria-live` regions, `prefers-reduced-motion`, a high-contrast theme.
- **Impressum and privacy page** (`/impressum`, `/datenschutz`, German), linked from the footer of every page. The owner's details live in one file, `features/legal/legal.config.ts`. A test fails when the code stores something in the browser that the privacy page does not list.
- **UI kit** (`/style-guide`) with two surfaces, an expressive one for the landing page and a quiet one for learning, built from the same components. `pnpm check:contrast` checks every text/background token pair against WCAG AA and runs in CI. See [`docs/design-system.md`](./docs/design-system.md).
- **Content pipeline:** a Claude structured-output exercise generator and a data validator that checks units, exercises and lexicon (not `roadmap.json`); see [Data pipeline](#data-pipeline).
- **Content API** (`apps/api`, NestJS 12 + Kysely + PostgreSQL): `GET /api/lexicon`, `/api/units`, `/api/units/:unitId/exercises`, `/api/health`, OpenAPI docs, idempotent seed from the JSON files, 503 when the database is down or content is not loaded, Dockerfile and `docker-compose.yml`. Responses equal the static files as JSON values. See [API endpoints](#api-endpoints). The web app reads content from it when `apiBaseUrl` is set (`pnpm start:api`) and falls back once to the static files on a network error, 5xx or timeout.
- **Admin app for the content** (`apps/admin`, `pnpm start:admin`): a word table with search and "what is missing" selections, an editor with a live preview of what learners see, and releases with a before/after comparison. Words start as drafts, may stay incomplete, and reach the site only with a release; `pnpm content:export` writes it into the JSON files. There is no login yet, so it answers only on the computer it runs on.
- **CI** (lint, styles, typecheck, tests, data validation, build) gating a GitHub Pages deploy; a separate `api` job runs migrate, seed and e2e tests against Postgres 17 and builds and smoke-tests the Docker image (the Pages deploy skips it).

### In progress / planned

- Backend beyond content: the API is groundwork. The remaining launch criteria are in [`AGENTS.md`](./AGENTS.md) and the design is in [`docs/backend-architecture.md`](./docs/backend-architecture.md).
- **Admin app:** the word lists of the course days, an archive and going back to an earlier release come next. Design: [`docs/admin-design.md`](./docs/admin-design.md).
- **The course in English:** `lexicon.json`, `units.json` and `roadmap.json` are empty until the words are entered; the pages say so and offer your own word lists.

### Not built yet

- **Authentication** (planned: email and password, JWT) and users.
- **Progress sync:** progress still lives only in `localStorage`; the API has no user data.
- **AI checks** of free-production answers (`POST /api/exercises/:id/check` is only a design).
- **Deployment of the API:** it runs locally, in Docker and in CI only; the live demo uses the static files.
- Rate limiting (needed before the API is exposed publicly).

### Vision

Described in [`docs/prd.md`](./docs/prd.md) as the product vision:

- Audio / listening (Hören) exercises and a voice pipeline.
- B2B: multi-tenant workspaces, company glossaries and onboarding simulations for staff.

> **Content language.** The interface is in English and German. The course will be explained in English; other languages come later. One constant, `CONTENT_LANG`, marks its texts for screen readers.

## Tech stack

Web: Angular 22 (standalone components, signals, `OnPush`, lazy routes) · TypeScript 6 · SCSS with BEM and design tokens · Vitest · ESLint + Stylelint. API: NestJS 12 (ESM, built with swc) · Kysely + `pg` (no ORM) · PostgreSQL (CI uses 17) · zod for env validation · helmet · OpenAPI via `@nestjs/swagger` · Vitest + supertest. Tooling: pnpm workspaces · Docker · GitHub Actions. Data scripts use Node's built-in test runner and `@anthropic-ai/sdk`.

Notable design choices:

- **One content source with a fallback.** Content services read through `core/api/content-source`: from the API when `apiBaseUrl` is set (the `api` build configuration, `pnpm start:api`), otherwise from `apps/web/public/data/*.json`. Progress is stored in `localStorage` through one helper, `core/storage/persistedSignal`, and is not synced to the server.
- **Kysely instead of an ORM**, SQL only in repositories, migrations applied by a script and never at app start; the reasoning is in [`docs/backend-architecture.md`](./docs/backend-architecture.md).
- **Resizer** (`core/resizer`): scales the root `font-size` with the viewport, so component styles use `em` and stay fluid.
- **Shared models** (`Word`, `Unit`, `Exercise` as a discriminated union, ...) live in `@o-servus/shared` and are used by the app. The scripts (plain `.mjs`) do not import them; their JSON schemas mirror the shared models and have to be kept in sync by hand.

## Data pipeline

```mermaid
flowchart LR
  D[Admin API, app planned] -->|draft, ready, release| P[(PostgreSQL)]
  P -->|pnpm content:export| J[lexicon.json, units.json]
  C[Claude API] -->|pnpm gen:exercises| E[exercises/day-N.json]
  J --> C
  E --> V{{pnpm validate:data}}
  J --> V
  E -->|HttpClient, default| S
  E -->|pnpm db:seed| P
  J -->|HttpClient, default| S[Angular services]
  J -->|pnpm db:seed, before the first edit| P
  P --> A[apps/api]
  A -->|"/api, when apiBaseUrl is set"| S
  S --> U[UI + localStorage progress]
```

The site itself needs no API: it reads the JSON files, which are written from the current release. The generator asks Claude for schema-constrained JSON, validates it against the real word ids, and writes the file only if validation passes; a human reviews the `git diff` before committing.

## Getting started

### Frontend (static, no database)

Requirements: Node from [`.nvmrc`](./.nvmrc) (22.23.1) and pnpm 10 (`corepack enable` picks the pinned version).

```bash
corepack enable
pnpm install
pnpm start          # dev server at http://localhost:4200
```

Checks (the same ones CI runs):

```bash
pnpm lint             # ESLint, recursive: web (TypeScript + Angular templates) and api
pnpm lint:styles      # Stylelint (SCSS / BEM)
pnpm typecheck        # tsc for the web app, shared and api (templates are additionally checked by `ng build`)
pnpm test             # Vitest (web, shared and api unit tests; no database needed)
pnpm test:scripts     # node:test for the data scripts
pnpm validate:data    # integrity of units, exercises and lexicon JSON
pnpm build            # production build of apps/web
pnpm build:admin      # production build of apps/admin
```

The exercise generator needs the day in `units.json` and, for a real call, a `.env` (copy [`.env.example`](./.env.example)); it is not needed to run the app:

```bash
pnpm gen:exercises -- --day 15 --dry-run      # print prompt and schema, no API key needed
pnpm gen:exercises -- --day 15                # call Claude (needs ANTHROPIC_API_KEY; ANTHROPIC_MODEL optional)
```

### Backend (optional)

Needs PostgreSQL 14+ (CI uses 17) or Docker. More detail, environment variables and decisions: [`apps/api/README.md`](./apps/api/README.md).

Local Postgres:

```bash
createdb o_servus_dev                 # once
cp -n .env.example .env               # or add DATABASE_URL=postgres://localhost:5432/o_servus_dev to your existing .env
pnpm db:migrate                       # builds apps/api, applies migrations
pnpm db:seed                          # idempotent: lexicon, units, exercises from apps/web/public/data
pnpm api:start                        # API in watch mode, http://localhost:3000
pnpm start:admin                      # instead of api:start: API and admin app, http://localhost:4300
pnpm start:api                        # second terminal: web app on :4200, reads content from the API via the /api proxy
```

Docker instead of a local Postgres (`docker-compose.yml`: `postgres:17-alpine` plus the API image; the API does not migrate on start):

```bash
docker compose up -d --build
docker compose run --rm --entrypoint sh api -c "node dist/database/cli.js up && node dist/seed/cli.js"
curl http://localhost:3000/api/health
```

Backend tests: `pnpm test` includes the api unit tests (no database). The e2e suite rolls every migration back, so it refuses to run unless the database name contains `test` (or `CI=true`):

```bash
createdb o_servus_test
DATABASE_URL=postgres:///o_servus_test pnpm test:e2e
```

Other API scripts: `pnpm build:api`, `pnpm db:migrate:down`, `pnpm db:reset` (dev only).

### API endpoints

OpenAPI UI: `http://localhost:3000/api/docs` (JSON: `/api/docs-json`) when the API is running.

| Route | Response |
|---|---|
| `GET /api/health` | 200 `{status:'ok',db:'up'}`; 503 when the database is down |
| `GET /api/lexicon?locale=` | the lexicon (`lexicon.json` without its file-only `note`); `locale` is a hint, only a malformed value is a 400 |
| `GET /api/units` | all units, in the order of `units.json` |
| `GET /api/units/:unitId/exercises` | exercises of one unit; 404 for an unknown unit or a unit without exercises, 400 for a malformed id |

Content endpoints answer 503 (not an empty 200) when the database is unreachable or migrated but not seeded.

## Repository layout

```
apps/
  web/                 Angular app (@o-servus/web)
    src/app/core/      api (content source), i18n, layout, resizer, storage, theme
    src/app/features/  landing, learning (words incl. playlists, lexicon, units, roadmap, profile), legal, style-guide
    public/data/       lexicon.json, units.json, roadmap.json, exercises/day-N.json
  api/                 NestJS content API (@o-servus/api)
    src/               config, database (Kysely, migrations), seed, health, lexicon, units, common
    test/              e2e tests (need PostgreSQL) with a small course of their own
packages/
  shared/              @o-servus/shared: domain models
scripts/               exercise generator, data validator, contrast check (+ node:test suites)
docker-compose.yml     local Postgres + API
docs/                  product and architecture docs, ai-workflow.md
.claude/               agent definitions, rules and skills
AGENTS.md, CLAUDE.md   agent constitution and code-style instructions
progress.md            current task status
drafts/checks.md       review log written by the reviewer agent
```

## How this repo is built

The app itself (landing, lexicon, trainer, roadmap, course units and exercise runners) was built by the author with AI assistance. The foundation work before the parallel phase (the monorepo fix, moving models into `@o-servus/shared`, removing the unused runtime Notion client, and the `typecheck` script for `apps/web`) was done by the Orchestrator session directly on `dev`, without worktrees or review. In Waves 1 and 2 the work was split into lanes done by Claude agents with exclusive write areas, each in its own git worktree and branch, reviewed by an independent reviewer agent: CI and deploy, the content pipeline, the storage refactor and tests, runner fixes, the lexicon regression fix, the dark-theme fix and these docs. The reviewer rejected two of the four Wave 1 branches on the first pass. Wave 3 added the backend in four lanes: H (`apps/api`, `api-dev` role), I (the web app reads content from the API), K (the `api` CI job) and L (these docs). The reviewer caught real defects before merge: a foreign key that made the seed fail for good when a course day was renumbered, `/api/units` answering `200 []` on an unseeded database while `/api/lexicon` answered 503, a lockfile that no longer matched `package.json` (`--frozen-lockfile` would have failed in CI, Docker and the Pages deploy), and CI-wide environment variables that leaked into the e2e run and broke its CORS test. Docker was not available on the development machine; the image was only built and smoke-tested by CI on GitHub, and lane H ran as a general-purpose agent following the `api-dev` definition, which was added mid-session (details in the workflow doc). The roles, ownership table, review loop with real examples and the limitations are in [`docs/ai-workflow.md`](./docs/ai-workflow.md). Other documentation is indexed in [`docs/index.md`](./docs/index.md) (internal docs are mostly in Russian).

## License

[MIT](./LICENSE)

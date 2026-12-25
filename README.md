# O-Servus

[![CI](https://github.com/Hndsm1917/O-Servus/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Hndsm1917/O-Servus/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

A study companion for the Austrian German exams (ÖIF, ÖSD). "Servus" is a casual Austrian hello and goodbye, and the course teaches the German people speak in Austria next to the textbook form. It has a course organised day by day (theory, vocabulary, six kinds of exercises), a word trainer, a lexicon with CEFR levels and a roadmap from A1 to C1.

**Live demo:** <https://hndsm1917.github.io/O-Servus/>, deployed from `main`.

The course is being rewritten in English. It holds ten words and no days yet; words are entered in the admin app. The demo shows the last release.

| | |
|---|---|
| ![Landing page](./docs/assets/screenshots/landing.png) <br> *Landing page* | ![Today, the first page of the learning area](./docs/assets/screenshots/today.png) <br> *Today: what to learn now* |
| ![Training session with a word, its translation and an example](./docs/assets/screenshots/trainer.png) <br> *Word trainer* | ![Lexicon with the details of one word](./docs/assets/screenshots/lexicon.png) <br> *Lexicon with the forms of a word* |
| ![Table of words in the admin app](./docs/assets/screenshots/admin-list.png) <br> *Admin: words and what is missing* | ![Editor of one word with a preview](./docs/assets/screenshots/admin-editor.png) <br> *Admin: editor with a live preview* |

*Screenshots: branch `dev` after release `v0.3.0`.*

## Features

**For learners** (`apps/web`)

- Lexicon with CEFR gating: words above the learner's level stay locked.
- A first page that says what to learn now and continues where the learner stopped.
- Repetition by date: a known word comes back after 1, 3, 7, 14 and 30 days, a mistake the next day.
- Word trainer for translation, gender (der/die/das) and plural, with decks by day and level and the learner's own playlists, typed in or loaded from a CSV file, and saved as one.
- Course days with six exercise types: transform, gap-fill, multiple-choice, speaking, free production and word drill.
- Roadmap from A1 to C1 with topics and exams.
- Interface in English and German; light, dark and high-contrast themes.
- WCAG 2.2 AA as the target level, checked with axe in the specs and a contrast check of all colour tokens in CI.
- No account, no cookies, no tracking. Progress stays in the browser. A test fails when the code stores something the privacy page does not list.

**For the editor** (`apps/admin`, `apps/api`)

- Word table with search and "what is missing" selections, an editor with a live preview, and releases with a before/after comparison.
- Words start as drafts and reach the site only with a release. `pnpm content:export` writes the release into the JSON files of the site.
- Exercises come from a generator that uses the Claude API with structured outputs and validates the result before it writes a file.

**Not built yet:** accounts, progress on the server, AI feedback on free answers, audio, and a deployed API. The admin has no login, so it answers only on the computer it runs on. The product vision, including onboarding for companies, is in [`docs/prd.md`](./docs/prd.md).

## Tech stack

| Part | Technology |
|---|---|
| Site and admin | Angular 22 (standalone, signals, `OnPush`, lazy routes), TypeScript 6, SCSS with BEM and design tokens |
| API | NestJS 12, Kysely, PostgreSQL, zod, OpenAPI |
| Tests | Vitest, axe-core, supertest, `node:test` for scripts |
| Tooling | pnpm workspaces, ESLint, Stylelint, Docker, GitHub Actions |

How the parts fit together and why they were chosen: [`docs/architecture.md`](./docs/architecture.md).

## Getting started

You need Node 22.23.1 (see [`.nvmrc`](./.nvmrc)) and pnpm 10 (`corepack enable` picks the pinned version).

```bash
corepack enable
pnpm install
pnpm start          # http://localhost:4200
```

That is enough for the site: it reads static files and needs no database.

### API and admin

These need PostgreSQL 14 or newer.

```bash
createdb o_servus_dev
cp -n .env.example .env     # keeps an existing .env; it needs DATABASE_URL
pnpm db:migrate
pnpm db:seed
pnpm start:admin            # admin on http://localhost:4300, API on http://localhost:3000
```

`pnpm start:api` runs the site against the API; start the API first with `pnpm api:start`. Endpoints, environment variables and the Docker setup are in [`apps/api/README.md`](./apps/api/README.md).

### Checks

```bash
pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test   # before every commit
pnpm test:scripts && pnpm validate:data && pnpm build          # CI runs these too
```

The end-to-end suite of the API rolls back every migration, so it runs only on a database with `test` in its name:

```bash
createdb o_servus_test
DATABASE_URL=postgres:///o_servus_test pnpm test:e2e
```

## Repository layout

```
apps/web          site for learners
apps/admin        content admin
apps/api          content API
packages/shared   domain models
packages/styles   design system
scripts           exercise generator, data validator, contrast and legal checks
docs              product and architecture
.claude           agent definitions, rules, skills
```

## Documentation

[`docs/README.md`](./docs/README.md) is the index. Good places to start:

- [`docs/architecture.md`](./docs/architecture.md): parts, content flow, decisions
- [`docs/ai-workflow.md`](./docs/ai-workflow.md): how Claude agents build this repository and how their work is reviewed
- [`progress.md`](./progress.md): what is done and what comes next

## License

[MIT](./LICENSE). The font Manrope is under the [SIL Open Font License](./packages/styles/fonts/OFL.txt).

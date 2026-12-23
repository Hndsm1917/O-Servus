# O-Servus

[![CI](https://github.com/Hndsm1917/O-Servus/actions/workflows/ci.yml/badge.svg?branch=dev)](https://github.com/Hndsm1917/O-Servus/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

O-Servus (Austrian German for a casual "hello / goodbye") is a study companion for the Austrian German exams (ÖIF / ÖSD). It teaches Austrian usage rather than only "textbook" German, and offers an A1 course organised day by day: theory, vocabulary, and six kinds of exercises per day, plus a vocabulary trainer, a CEFR-gated lexicon and an A1–C1 roadmap. The MVP is a static Angular app (JSON files and `localStorage`, no backend), and the repository doubles as a showcase of a multi-agent development workflow, described in [`docs/ai-workflow.md`](./docs/ai-workflow.md).

**Live demo:** <https://hndsm1917.github.io/O-Servus/> (deployed from `main`; it goes live after the first merge to `main`).

## Screenshots

| | |
|---|---|
| ![Landing page](./docs/assets/screenshots/landing.png) <br> *Landing page* | ![A course day with exercises](./docs/assets/screenshots/unit-day.png) <br> *A course day (unit) with exercises* |
| ![Word trainer](./docs/assets/screenshots/trainer.png) <br> *Word trainer* | ![A1–C1 roadmap](./docs/assets/screenshots/roadmap.png) <br> *A1–C1 roadmap* |

## Features

### Implemented

- **Landing page** with a language switcher; the theme (light, dark, high contrast) is switched in the learning area.
- **Lexicon** with CEFR level gating (words above your level stay locked).
- **Word trainer** with translation, gender (der/die/das) and plural modes; decks by course day, level or playlist; your own playlists with custom words.
- **15-day A1 course** (`/learning/units`, `/learning/units/:day`) with 6 exercise types: transform, gap-fill, multiple-choice, speaking and free-production (self-check against a checklist), and word-drill. Per-day progress, day summary and a "reset day" button.
- **A1–C1 roadmap** with topics and exams per level.
- **i18n** (English, German) via a typed dictionary; the landing page is currently English only.
- **Accessibility:** skip link, `lang="de"` on German text, `aria-live` regions, `prefers-reduced-motion`, a high-contrast theme.
- **Content pipeline:** Notion sync for words and units, a Claude structured-output exercise generator, and a data validator that guards every JSON file (see [Data pipeline](#data-pipeline)).
- **CI** (lint, styles, typecheck, tests, data validation, build) gating a GitHub Pages deploy.

### In progress / planned

- Backend `apps/api`: **planned, the directory does not exist yet**. Launch criteria are in [`AGENTS.md`](./AGENTS.md) and the design is in [`docs/backend-architecture.md`](./docs/backend-architecture.md).
- Course days 16–28 (the data covers days 1–15).
- German translation of the landing page.

### Vision

Not built; described in [`docs/prd.md`](./docs/prd.md) as the product vision:

- AI checking of free-production answers at runtime.
- Audio / listening (Hören) exercises and a voice pipeline.
- B2B: multi-tenant workspaces, company glossaries and onboarding simulations for staff.

> **Content language.** The course content (unit theory and instructions in `units.json`) is currently written for Russian-speaking learners, while the UI is available in English and German. Translating the content is on the to-do list.

## Tech stack

Angular 22 (standalone components, signals, `OnPush`, lazy routes) · TypeScript 6 · SCSS with BEM and design tokens · Vitest · ESLint + Stylelint · pnpm workspaces · GitHub Actions. Data scripts use Node's built-in test runner, `@notionhq/client` and `@anthropic-ai/sdk`.

Notable design choices:

- **Static data behind services.** The app reads `apps/web/public/data/*.json` and stores progress in `localStorage` through one helper, `core/storage/persistedSignal`. Services expose signals, so swapping the storage for an API later touches the services, not the components.
- **Resizer** (`core/resizer`): scales the root `font-size` with the viewport, so component styles use `em` and stay fluid.
- **Shared models** (`Word`, `Unit`, `Exercise` as a discriminated union, ...) live in `@o-servus/shared` and are used by both the app and the scripts' schemas.

## Data pipeline

```mermaid
flowchart LR
  N[(Notion databases)] -->|pnpm sync:words / sync:units| J[apps/web/public/data JSON]
  C[Claude API] -->|pnpm gen:exercises| E[exercises/day-N.json]
  E --> V{{pnpm validate:data}}
  J --> V
  V --> J
  J -->|HttpClient| S[Angular services]
  S --> U[UI + localStorage progress]
```

Notion is only used offline by scripts; the token never reaches the browser bundle. The generator asks Claude for schema-constrained JSON, validates it against the real word ids, and writes the file only if validation passes; a human reviews the `git diff` before committing.

## Getting started

Requirements: Node from [`.nvmrc`](./.nvmrc) (22.23.1) and pnpm 10 (`corepack enable` picks the pinned version).

```bash
corepack enable
pnpm install
pnpm start          # dev server at http://localhost:4200
```

Checks (the same ones CI runs):

```bash
pnpm lint             # ESLint (TypeScript + Angular templates)
pnpm lint:styles      # Stylelint (SCSS / BEM)
pnpm typecheck        # tsc in every workspace package
pnpm test             # Vitest (web + shared)
pnpm test:scripts     # node:test for the data scripts
pnpm validate:data    # integrity of units, words and exercises JSON
pnpm build            # production build of apps/web
```

Content scripts need a `.env` (copy [`.env.example`](./.env.example)); they are not needed to run the app:

```bash
pnpm sync:words                               # Notion -> words.json
pnpm sync:units                               # Notion -> units.json
pnpm gen:exercises -- --day 15 --dry-run      # print prompt and schema, no API key needed
pnpm gen:exercises -- --day 15                # call Claude (needs ANTHROPIC_API_KEY; ANTHROPIC_MODEL optional)
```

## Repository layout

```
apps/
  web/                 Angular app (@o-servus/web)
    src/app/core/      i18n, layout, resizer, storage, theme
    src/app/features/  landing, learning (words, lexicon, units, roadmap, playlists, profile), style-guide
    public/data/       words.json, units.json, lexicon.json, roadmap.json, exercises/day-N.json
packages/
  shared/              @o-servus/shared: domain models
scripts/               Notion sync, exercise generator, data validator (+ node:test suites)
docs/                  product and architecture docs, ai-workflow.md
.claude/               agent definitions, rules and skills
AGENTS.md, CLAUDE.md   agent constitution and code-style instructions
progress.md            current task status
drafts/checks.md       review log written by the reviewer agent
```

## How this repo is built

The code was developed by a team of Claude agents with exclusive write areas, working in parallel git worktrees under a human-led Orchestrator, with an independent reviewer who rejected two of the four first branches. The roles, ownership table, review loop with real examples and the limitations are in [`docs/ai-workflow.md`](./docs/ai-workflow.md). Other documentation is indexed in [`docs/index.md`](./docs/index.md) (internal docs are mostly in Russian).

## License

[MIT](./LICENSE)

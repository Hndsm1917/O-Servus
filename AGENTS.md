# O-Servus: guide for agents

Entry point for every coding agent, whatever the tool or model. Claude Code loads this file through [`CLAUDE.md`](./CLAUDE.md), which adds the code style.

O-Servus teaches Austrian German. Today it is a learning site with a content pipeline; the product vision adds onboarding of international staff for companies ([`docs/prd.md`](./docs/prd.md)). The map of all documents is [`docs/README.md`](./docs/README.md), the current work is in [`progress.md`](./progress.md).

**Stack:** Angular 22, TypeScript 6, SCSS with BEM, NestJS 12, Kysely, PostgreSQL, pnpm workspaces, Vitest.

**State:** the site runs on static files (`apps/web/public/data/*.json` and `localStorage`). `apps/api` serves the same content from PostgreSQL and carries the content admin. There are no accounts and no progress on the server, and the API is not deployed. The course holds ten words for the demo and no days; words are entered in the admin.

## Commands

```bash
pnpm start            # site, http://localhost:4200
pnpm start:admin      # admin app and API, http://localhost:4300 (needs the database)
pnpm start:api        # site that reads content from the API
pnpm api:start        # API in watch mode, http://localhost:3000 (OpenAPI: /api/docs)

pnpm lint             # ESLint: TypeScript and Angular templates
pnpm lint:styles      # Stylelint: SCSS and BEM
pnpm typecheck        # tsc for apps and packages
pnpm test             # Vitest, no database needed
pnpm test:scripts     # node:test for scripts/, includes the contrast check
pnpm test:e2e         # API against PostgreSQL; the database name must contain "test"
pnpm validate:data    # units, exercises and lexicon (roadmap.json is not checked)
pnpm check:contrast   # WCAG AA for the colour pairs listed in the script
pnpm build            # site; also build:admin, build:api

pnpm db:migrate       # build the API and apply migrations
pnpm db:seed          # content from apps/web/public/data into the database
pnpm content:export   # current release of the admin into lexicon.json and units.json
pnpm gen:exercises -- --day N [--dry-run]   # exercises of one day with the Claude API
```

**Before every commit** these are green: `pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test`. CI also runs `validate:data`, `test:scripts`, the builds and the API job.

## Layout

```
apps/
  web/        site (Angular): src/app/core, src/app/features, public/data
  admin/      content admin (Angular): words and releases
  api/        content API (NestJS): config, database, seed, health, lexicon, units, admin
packages/
  shared/     @o-servus/shared: domain models (Word, Unit, Exercise, Lexeme)
  styles/     @o-servus/styles: design tokens, surfaces, components, fonts
scripts/      exercise generator, data validator, contrast and legal checks
docs/         product and architecture
.claude/      agent definitions, rules, skills
drafts/       checks.md is the review log; .local/ is private and not in git
```

## Rules

Detailed rules live in [`.claude/rules/`](./.claude/rules) and apply to every agent:

| File | Covers |
|---|---|
| [`angular-code-style.md`](./.claude/rules/angular-code-style.md) | `apps/web`, `apps/admin` |
| [`scss-bem.md`](./.claude/rules/scss-bem.md) | styles and tokens |
| [`backend.md`](./.claude/rules/backend.md) | `apps/api` |
| [`data-and-content.md`](./.claude/rules/data-and-content.md) | JSON data, `scripts/` |
| [`testing.md`](./.claude/rules/testing.md) | specs |
| [`documentation.md`](./.claude/rules/documentation.md) | every `.md` file |

Always:

- State is Angular signals. `localStorage` is reached only through `persistedSignal` in `core/storage`, with keys `o-servus-*`.
- German text carries `lang="de"`, course text carries `appContentLang`.
- Words and days come from the admin, exercises from the generator. The JSON files are not edited by hand.
- Secrets come from the environment and never reach code or logs.
- The repository is public, and git keeps what was committed once. Customer data, company glossaries, vocabulary made for a pilot, prices and business notes stay in `drafts/.local/`.
- A new npm dependency is agreed in `progress.md` first.

## Roles

| Role | Does | Writes to |
|---|---|---|
| Orchestrator | reads `progress.md`, splits the work, merges, records the state | `progress.md` as a whole and files without an owner |
| Developer | implements a task with its tests | its own area, see below |
| Reviewer | checks work it did not write | `drafts/checks.md` |
| Generator | produces exercises with the scripts | `apps/web/public/data/exercises/` |
| Researcher | collects context | `drafts/.local/research/` (not in git) |

- A developer never reviews its own work.
- Generated content is committed only after the validator passes and a person has read the diff.
- Every agent reads `progress.md` at the start and updates the line of its own task there at the end of each step, nothing else.

### File ownership

Areas do not overlap, so branches can run in parallel and merge without conflicts. The definitions are in [`.claude/agents/`](./.claude/agents).

| Agent | Writes only to |
|---|---|
| `exercise-dev` | `apps/web/src/app/features/learning/units/**` except `units-progress.service.ts` and its spec; i18n keys `exercises`, `unitPage`, `unitsPage` |
| `quality` | in `apps/web/src/app`: `core/storage/**`, `core/theme/**`, `core/api/**`, `core/i18n/locale.service.ts`, `units-progress.service.ts`, the services of words, lexicon and landing, all with their specs |
| `api-dev` | `apps/api/**`, `docker-compose.yml`, API variables in `.env.example`, root scripts `api:*`, `db:*`, `test:e2e` |
| `data-pipeline` | `scripts/**`, the other root scripts, the generator variables in `.env.example` |
| `platform` | `.github/**`, deploy options in `apps/web/angular.json` |
| `docs-writer` | `README.md`, `docs/**`, `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, `.claude/skills/**` |
| `content-generator` | `apps/web/public/data/exercises/**`, only through `pnpm gen:exercises` |
| `reviewer` | `drafts/checks.md` |

Everything else, including `apps/admin`, `packages/**`, the remaining features of `apps/web`, the other i18n keys and `pnpm-lock.yaml`, belongs to the Orchestrator, which can lend a file to an agent for one task.

### Parallel work

1. The Orchestrator starts from a green `dev` and gives each agent its own git worktree, its task from `progress.md` and the definition of done.
2. The agent works in a branch `<type>/<scope>`, makes Conventional Commits and runs the checks above together with `pnpm build`.
3. `reviewer` checks the branch and writes the verdict to `drafts/checks.md`, and to the pull request if there is one.
4. Findings go back to the author. After approval the Orchestrator merges into `dev` and updates `progress.md`.
5. `main` receives only releases: it deploys the public demo.

How this has worked in practice, with examples and limits: [`docs/ai-workflow.md`](./docs/ai-workflow.md).

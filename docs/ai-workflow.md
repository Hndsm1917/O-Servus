# AI workflow: how O-Servus is built by agents

This document describes how the repository is developed with Claude Code agents and what actually happened in the parallel rounds ("Wave 1" in detail, Wave 2 and Wave 3 where noted). It is based on the git history, [`AGENTS.md`](../AGENTS.md), [`.claude/agents/`](../.claude/agents), [`progress.md`](../progress.md) and the review log [`drafts/checks.md`](../drafts/checks.md) (written in Russian).

## Roles

| Role | Who | What it does |
|---|---|---|
| Orchestrator | The main Claude Code session, steered by the human | Reads `progress.md`, splits work into lanes, launches agents, merges reviewed branches, records status. Owns shared files (`progress.md`, `pnpm-lock.yaml`, i18n outside a lane's keys). |
| Developer agents | `exercise-dev`, `data-pipeline`, `platform`, `quality`, `api-dev`, `docs-writer` | Implement one lane each, inside an exclusive write area. |
| Reviewer | `reviewer` | Reviews branches it did not write; its only writable file is `drafts/checks.md`. It never fixes code, findings go back to the author. |
| Generator | `content-generator` | Produces exercise JSON, only through `pnpm gen:exercises` and only after the validator passes. |

Agent definitions are in [`.claude/agents/*.md`](../.claude/agents); they were added in [`9466e0b`](https://github.com/Hndsm1917/O-Servus/commit/9466e0b) together with the parallel-work protocol in `AGENTS.md`.

## File ownership

Every developer agent may write only in its own area, so lanes cannot touch the same lines and merges stay mechanical.

| Agent | Writes only in |
|---|---|
| `exercise-dev` | `features/learning/units/**` (except the progress service and its spec), i18n keys `exercises`, `unitPage`, `unitsPage` |
| `data-pipeline` | `scripts/**`, the `scripts` block of the root `package.json`, `.env.example` |
| `platform` | `.github/**`, deploy options in `apps/web/angular.json` |
| `api-dev` | `apps/api/**`, `docker-compose.yml`, API and database variables in `.env.example` (append only), root scripts `api:*`, `db:*`, `test:e2e` |
| `quality` | `core/storage/**`, `core/theme/**`, `locale.service.ts`, services in words / lexicon / landing and the progress services with their specs; plus the three components that used `document.querySelector` |
| `docs-writer` | `README.md`, `docs/**`, `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, `.claude/skills/**` |
| `reviewer` | `drafts/checks.md` |
| `content-generator` | `apps/web/public/data/exercises/**` |

The full table is in `AGENTS.md`. When a review finds that a lane needs a file outside its area, the table is amended by the Orchestrator ([`d7d48bd`](https://github.com/Hndsm1917/O-Servus/commit/d7d48bd) extended the `quality` area after the lane D review).

## Worktrees, branches, merges

- One git worktree per agent (`isolation: worktree`) and one branch per lane, named `<type>/<scope>`: `chore/ci-and-deploy`, `feat/exercise-runners-hardening`, `feat/content-pipeline`, `refactor/storage-and-tests`.
- Small Conventional Commits inside a lane.
- Lanes are merged into `dev` with merge commits, so each lane stays visible as a bubble in `git log --graph`:
  [`c95619c`](https://github.com/Hndsm1917/O-Servus/commit/c95619c) (C, CI and deploy),
  [`d66db2f`](https://github.com/Hndsm1917/O-Servus/commit/d66db2f) (A, runners),
  [`a6336ac`](https://github.com/Hndsm1917/O-Servus/commit/a6336ac) (B, content pipeline),
  [`606ebb8`](https://github.com/Hndsm1917/O-Servus/commit/606ebb8) (D, storage and tests).
- Planned merge order was C, D, A, B; the actual order was C, A, B, D.

```mermaid
sequenceDiagram
  participant H as Human
  participant O as Orchestrator
  participant D as Developer agent (worktree + branch)
  participant R as Reviewer
  participant CI as CI (GitHub Actions)
  H->>O: goal for the wave
  O->>D: task row from progress.md + Definition of Done
  D->>D: commits, lint / styles / typecheck / test / build
  D-->>O: branch ready
  O->>R: review branch
  R->>R: read every changed file, run checks, try to break tests
  R-->>O: verdict in drafts/checks.md
  alt rejected or warnings
    O->>D: findings, author fixes
    D-->>O: fix commits
    O->>R: re-review
  end
  O->>O: merge commit into dev, update progress.md
  O->>CI: push, CI gates the Pages deploy from main
  H->>H: decides what ships
```

## The review loop in practice

Wave 1 ran four lanes in parallel. In Wave 1 the reviewer wrote six entries in `drafts/checks.md`: first-pass reviews of all four lanes (A and B rejected, C and D approved with warnings) and two re-reviews that turned the rejections into approvals. Two of four branches were rejected on the first pass.

Test counts grew from 24 to 109 web tests, plus 5 in `packages/shared` and 22 `node:test` tests for the scripts (32 after Wave 2 added the lexicon builder).

Reviewer-found bugs in Wave 1 that the authors' own tests did not catch:

1. **Reset did not remount the exercise runners** (lane A). The "reset day" button cleared progress, but the runners kept their completed state, so the day could not be replayed without a reload. The author's test only asserted on the progress set, so deleting the fix left all 44 tests green. The reviewer reproduced it. The fix ([`3c643dd`](https://github.com/Hndsm1917/O-Servus/commit/3c643dd)) resets runners through a `done` input, and the test now checks the runners through the UI ([`0ef1112`](https://github.com/Hndsm1917/O-Servus/commit/0ef1112)).
2. **The generator would deadlock on ungenerated days** (lane B). It validated the whole dataset before writing, so after syncing days 16-20 from Notion, generating day 16 would always fail on a missing `day-17.json`. The reviewer reproduced this on a copy of the data (no Units database exists yet). Fixed in [`5c0dd8f`](https://github.com/Hndsm1917/O-Servus/commit/5c0dd8f) by validating only the new day and printing other days' problems as warnings; the validator got that warning mode in [`e96d900`](https://github.com/Hndsm1917/O-Servus/commit/e96d900).
3. **The Notion units sync would have capped relations at 25** (lane B). No data was ever truncated, because the sync had not run against a real database; on its first run, day 7 (105 word ids) and day 14 (83) would have been cut to 25. Fixed in [`4023115`](https://github.com/Hndsm1917/O-Servus/commit/4023115) with paginated retrieval (and [`95f461b`](https://github.com/Hndsm1917/O-Servus/commit/95f461b) for a full inline relation).
4. **`persistedSignal.update` made a tracked read** (lane D). It read the value with `state()` inside `update`, so calling it in an `effect` created a dependency on the signal it writes and could loop forever. Fixed by making the read `untracked` in [`3ff0169`](https://github.com/Hndsm1917/O-Servus/commit/3ff0169).
5. **`catchError` swallowed server errors** (lane A). Any error on loading a day's exercises showed "coming soon"; now only a 404 does, and other errors show a load error ([`c14be92`](https://github.com/Hndsm1917/O-Servus/commit/c14be92)).

The Orchestrator's own mutation check on lane D (remove the fix, see whether the test fails) showed that the regression test for bug 4 hung instead of failing; it was changed to fail fast in [`166073e`](https://github.com/Hndsm1917/O-Servus/commit/166073e).

Wave 2 added an evidence source that is not a test: before writing the README, the Orchestrator took screenshots of the production build in headless Chrome and found two bugs that neither tests nor code review had caught (see the "Wave 2" section of `drafts/checks.md`):

- **Lexicon regression** since `ddc849b`: the trainer, the day decks and every word-drill ran on a 6-lexeme prototype `lexicon.json`, so the day decks were empty. Lane F rebuilt it from `words.json` (`pnpm build:lexicon`) and made the validator require every `wordIds` entry to resolve in the lexicon. The reviewer's warnings (mixed Russian/English translations, seeds overwritten on the second run) were fixed before the merge ([`060c97d`](https://github.com/Hndsm1917/O-Servus/commit/060c97d)).
- **Invisible hero text in the dark theme** (contrast 1.59:1). Lane G fixed it with theme-independent on-dark tokens and OnPush on the root component. The reviewer rejected the first version: it made card text in the high-contrast mode unreadable (1.00:1 and 1.17:1, measured from computed styles and screenshots). After the fix it was approved ([`dfdb8fd`](https://github.com/Hndsm1917/O-Servus/commit/dfdb8fd)).
- The reviewer also rejected the first version of this documentation (lane E) for claims that did not match the code: day decks that were still empty at that moment, a typecheck claim, an overstated "built by agents" claim, and an inverted description of one bug. Those are the claims corrected in the current text.

Lesser findings (deploy not gated on CI, over-broad workflow permissions, no `@default` in a template switch, test titles) were handled the same way: written to the log with file and line, fixed by the author, re-checked.

## Guard rails

- **Instructions.** [`CLAUDE.md`](../CLAUDE.md) and [`.claude/rules/`](../.claude/rules) define the code style (standalone components, signals, `inject()`, BEM, design tokens, no `any`, no hard-coded UI strings). [`.claude/skills/`](../.claude/skills) hold repeatable procedures (sync Notion, generate exercises, add an exercise type, new component).
- **Linters.** ESLint (recursive: `apps/web` with Angular templates, and `apps/api`) and Stylelint with a BEM pattern check.
- **Types.** `pnpm typecheck` runs `tsc` for the app (including specs), for `@o-servus/shared` and for `apps/api`, and `ng build` additionally checks the templates; domain models exist once, in `@o-servus/shared`.
- **Data validator.** `pnpm validate:data` checks units, exercises, words and lexicon (schema, unknown keys, `wordIds` that must exist). The generator refuses to write a file that fails validation.
- **CI.** [`ci.yml`](../.github/workflows/ci.yml) runs lint, styles, typecheck, tests, data validation, script tests and build on pushes and pull requests; a separate `api` job runs migrate, seed and e2e against Postgres 17, then builds the Docker image and smoke-tests it (the Pages deploy skips it via `skip_api`). [`deploy.yml`](../.github/workflows/deploy.yml) reuses it as a required job before publishing to GitHub Pages ([`e9363d7`](https://github.com/Hndsm1917/O-Servus/commit/e9363d7)).
- **Review.** Independent reviewer per branch, with a write-restricted role.

## Wave 3: the backend

Wave 3 added `apps/api` (NestJS 12, Kysely, PostgreSQL) and four lanes. The sources are the git history, the "Wave 3" entries of `drafts/checks.md` and the "Wave 3" section of `progress.md`. The owner's decisions went in before the lanes started: Kysely without an ORM, content API first, authentication later, API not deployed (the Pages demo stays static). The agent definition and the plan were committed in [`a3cbecb`](https://github.com/Hndsm1917/O-Servus/commit/a3cbecb).

| Lane | Agent | Branch | Merge into `dev` | Review outcome |
|---|---|---|---|---|
| I: web reads content from the API | `quality` | `feat/web-api-source` | [`150d4a7`](https://github.com/Hndsm1917/O-Servus/commit/150d4a7) | warnings, fixed in [`c36a950`](https://github.com/Hndsm1917/O-Servus/commit/c36a950) |
| H: `apps/api` | general-purpose agent following `api-dev.md` | `feat/api-content` | [`3c2b989`](https://github.com/Hndsm1917/O-Servus/commit/3c2b989) | warnings, then rejected on re-review (one blocker), then merged after the lockfile fix |
| K: `api` job in CI | `platform` | `chore/ci-api` | [`c083c64`](https://github.com/Hndsm1917/O-Servus/commit/c083c64) | rejected, then approved |
| L: documentation (this text) | `docs-writer` | `docs/backend` | see `git log` | reviewed; see `drafts/checks.md`, Wave 3 |

Two things to say plainly:

- **Lane H did not run as `api-dev`.** The `api-dev` definition ([`a3cbecb`](https://github.com/Hndsm1917/O-Servus/commit/a3cbecb)) was added to `.claude/agents/` in the middle of the session, so lane H could not be launched as that agent. It ran as a general-purpose agent that was told to follow [`.claude/agents/api-dev.md`](../.claude/agents/api-dev.md). The write-area restriction was therefore a prompt instruction, not something an agent definition applied.
- **Docker was never built on the development machine** (not installed there). The Dockerfile, `docker-compose.yml` and the smoke test were checked by simulating the image layout with `pnpm deploy` (in the lane H and K reviews) and then by CI on GitHub: [run 51421608390](https://github.com/Hndsm1917/O-Servus/actions/runs/51421608390) (push to `dev` at `71a19bb`) succeeded, including the "Build Docker image" and "Smoke test image" steps, as the reviewer confirmed through the GitHub API.

What the reviewer caught before the merge ([`drafts/checks.md`](../drafts/checks.md), "Wave 3"):

1. **A foreign key broke the seed for good** (lane H). `lexeme_units.day` referenced `units.day` without `ON UPDATE`: renumbering a course day while keeping the unit id made every later seed fail (reproduced with day-15 renumbered to 16). The relation was also stored twice. The fix is one table, `unit_lexemes`, keyed by `units.id`, plus a deferrable unique constraint on `units.day` so swaps work inside one transaction.
2. **An unseeded database answered `200 []`** (lane H). `/api/units` returned an empty list while `/api/lexicon` returned 503, so the frontend would have shown an empty course without falling back to the static files. All content endpoints now answer 503 until the seed has run, and an e2e test covers it.
3. **A stale lockfile** (lane H, found in the second review, the only blocker). `@swc/core` was pinned to `1.16.0` in the manifest but `^1.16.0` stayed in `pnpm-lock.yaml`, so `pnpm install --frozen-lockfile` would have failed in CI, in the Docker image and in the Pages deploy. The lockfile was fixed before the merge (the final commits are [`5866a02`](https://github.com/Hndsm1917/O-Servus/commit/5866a02), [`6323603`](https://github.com/Hndsm1917/O-Servus/commit/6323603), [`4fa6f4e`](https://github.com/Hndsm1917/O-Servus/commit/4fa6f4e)).
4. **An environment leak in CI** (lane K). `CORS_ORIGINS` and `PORT` were set for the whole `api` job and reached the e2e run, so the CORS test failed every time (43 of 44 passing in the reviewer's reproduction). Also missing: `setup-buildx-action` (the `docker` driver cannot export a GitHub Actions cache), and after the merge of `apps/api` the Pages deploy would have waited for Postgres and a Docker build. Fixed in [`f8ffbd8`](https://github.com/Hndsm1917/O-Servus/commit/f8ffbd8) (the Pages deploy now passes `skip_api`).
5. **Lane I, a bug that predates the branch.** One missing exercise file (a 404) made `forkJoin` fail and left the roadmap empty. Fixed in [`c36a950`](https://github.com/Hndsm1917/O-Servus/commit/c36a950) together with an 8 second timeout for API calls.

Smaller findings in lane H (missing `.dockerignore`, SQLSTATE classes mapped to 500 instead of 503, no OpenAPI response schemas, no helmet, lexicon assembled from five queries without a snapshot) were fixed before the merge. One was left in the backlog: the unique `(headword, part_of_speech)` rule forbids homonyms such as two `die Bank`.

One caveat about the evidence: the reviewer cited commits `706fae4`, `c1a1acb`, `07d4dca`, `9ac3e2c`, `134a731` and `a8034f2`, which exist in the repository but are not reachable from `dev`. The lane H branch was rewritten into three commits before the merge; the Orchestrator checked by hand that the difference between the reviewed and the final version matched the review findings (this is recorded in the log), and re-ran the whole check suite on `dev` after the merge (web 124, api 44, shared 5 tests; e2e 58/58). The reviewer re-ran web 124, api 44, shared 5 and e2e 58/58 on a fresh PostgreSQL 14.11 database.

## Human versus agents

The human sets the goals and priorities, decides the product direction and what ships, supplies credentials and external setup (Notion, Anthropic key, enabling GitHub Pages), and gives the final say on merges. Agents plan within a lane, write code and tests, review each other's work, and keep `progress.md` current. No agent can approve its own work.

## Limitations and lessons

- Worktrees were created from a stale `main` instead of `dev` and had to be reset to `dev` before work started. This is evidenced only in the agents' own reports and in the instructions the Orchestrator now gives (`git switch -C <branch> dev`), not in git history. The orchestration should pin the base branch explicitly.
- Pull requests were not used in any wave so far: the `gh` CLI was not available, so reviews happened on local branches, were logged in `drafts/checks.md`, and branches were merged locally. The "PR comments" part of the protocol in `AGENTS.md` is therefore aspirational so far.
- The generator and the Notion sync were verified against mock APIs only; no real Anthropic or Notion call has been made by the reviewer (stated in the review verdict).
- Author tests missed five real bugs in Wave 1. Test count is not a quality measure; the reviewer's habit of removing a fix and watching whether tests fail (mutation check) was what found weak tests; the Orchestrator's mutation check on lane D is evidenced by [`166073e`](https://github.com/Hndsm1917/O-Servus/commit/166073e), not by a log entry.
- Review verdicts are written in Russian, as is most internal documentation; the README and this file are in English.
- The reviewer is the same model family as the authors, so shared blind spots are possible. CI and the human remain the independent layers.

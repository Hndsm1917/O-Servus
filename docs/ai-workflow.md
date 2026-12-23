# AI workflow: how O-Servus is built by agents

This document describes how the repository is developed with Claude Code agents and what actually happened during the first parallel round ("Wave 1"). It is based on the git history, [`AGENTS.md`](../AGENTS.md), [`.claude/agents/`](../.claude/agents), [`progress.md`](../progress.md) and the review log [`drafts/checks.md`](../drafts/checks.md) (written in Russian).

## Roles

| Role | Who | What it does |
|---|---|---|
| Orchestrator | The main Claude Code session, steered by the human | Reads `progress.md`, splits work into lanes, launches agents, merges reviewed branches, records status. Owns shared files (`progress.md`, `pnpm-lock.yaml`, i18n outside a lane's keys). |
| Developer agents | `exercise-dev`, `data-pipeline`, `platform`, `quality`, `docs-writer` | Implement one lane each, inside an exclusive write area. |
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
- **Linters.** ESLint (TypeScript and Angular templates) and Stylelint with a BEM pattern check.
- **Types.** `pnpm typecheck` runs `tsc` for the app (including specs) and for `@o-servus/shared`, and `ng build` additionally checks the templates; domain models exist once, in `@o-servus/shared`.
- **Data validator.** `pnpm validate:data` checks units, exercises, words and lexicon (schema, unknown keys, `wordIds` that must exist). The generator refuses to write a file that fails validation.
- **CI.** [`ci.yml`](../.github/workflows/ci.yml) runs lint, styles, typecheck, tests, data validation, script tests and build on pushes and pull requests. [`deploy.yml`](../.github/workflows/deploy.yml) reuses it as a required job before publishing to GitHub Pages ([`e9363d7`](https://github.com/Hndsm1917/O-Servus/commit/e9363d7)).
- **Review.** Independent reviewer per branch, with a write-restricted role.

## Human versus agents

The human sets the goals and priorities, decides the product direction and what ships, supplies credentials and external setup (Notion, Anthropic key, enabling GitHub Pages), and gives the final say on merges. Agents plan within a lane, write code and tests, review each other's work, and keep `progress.md` current. No agent can approve its own work.

## Limitations and lessons

- Worktrees were created from a stale `main` instead of `dev` and had to be reset to `dev` before work started. This is evidenced only in the agents' own reports and in the instructions the Orchestrator now gives (`git switch -C <branch> dev`), not in git history. The orchestration should pin the base branch explicitly.
- Pull requests were not used for Wave 1: the `gh` CLI was not available, so reviews happened on local branches, were logged in `drafts/checks.md`, and branches were merged locally. The "PR comments" part of the protocol in `AGENTS.md` is therefore aspirational so far.
- The generator and the Notion sync were verified against mock APIs only; no real Anthropic or Notion call has been made by the reviewer (stated in the review verdict).
- Author tests missed five real bugs in Wave 1. Test count is not a quality measure; the reviewer's habit of removing a fix and watching whether tests fail (mutation check) was what found weak tests; the Orchestrator's mutation check on lane D is evidenced by [`166073e`](https://github.com/Hndsm1917/O-Servus/commit/166073e), not by a log entry.
- Review verdicts are written in Russian, as is most internal documentation; the README and this file are in English.
- The reviewer is the same model family as the authors, so shared blind spots are possible. CI and the human remain the independent layers.

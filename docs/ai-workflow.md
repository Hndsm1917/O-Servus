# AI workflow

> **Status:** in use; a record of how the repository was built, with its limits · **Updated:** 2026-12-24

O-Servus is developed with Claude Code agents. This page describes the process and what happened in practice. Its sources are the git history, [`AGENTS.md`](../AGENTS.md), [`.claude/agents/`](../.claude/agents), [`progress.md`](../progress.md) and the review log [`drafts/checks.md`](../drafts/checks.md).

## Roles

| Role | Who | Does |
|---|---|---|
| Human | the owner | sets goals and priorities, decides what ships, supplies credentials, has the last word on merges |
| Orchestrator | the main Claude Code session | splits the work into lanes, starts agents, merges reviewed branches, records the state |
| Developers | `exercise-dev`, `data-pipeline`, `platform`, `quality`, `api-dev`, `docs-writer` | implement one lane each inside an area of their own |
| Reviewer | `reviewer` | checks branches it did not write; it writes to the review log only and never fixes code |
| Generator | `content-generator` | produces exercises with `pnpm gen:exercises`, never by hand |

No agent approves its own work.

## Process

```mermaid
sequenceDiagram
  participant H as Human
  participant O as Orchestrator
  participant D as Developer (worktree and branch)
  participant R as Reviewer
  participant CI as CI
  H->>O: goal
  O->>D: task and definition of done
  D->>D: commits, lint, typecheck, tests, build
  D-->>O: branch is ready
  O->>R: review the branch
  R->>R: read every changed file, run the checks, try to break the tests
  R-->>O: verdict in drafts/checks.md
  alt findings
    O->>D: findings
    D-->>O: fixes
    O->>R: second review
  end
  O->>O: merge into dev, update progress.md
  O->>CI: push
  H->>H: decides about the release to main
```

- **One worktree and one branch per lane**, named `<type>/<scope>`. Lanes are merged with merge commits, so each one stays visible in `git log --graph`.
- **File ownership.** Every agent writes only in its own area, so parallel lanes cannot touch the same lines. The table is in [`AGENTS.md`](../AGENTS.md#file-ownership). When a lane needs a file outside its area, the Orchestrator amends the table ([`d7d48bd`](https://github.com/Hndsm1917/O-Servus/commit/d7d48bd)).

## Guard rails

| Guard | What it does |
|---|---|
| Instructions | [`CLAUDE.md`](../CLAUDE.md) and [`.claude/rules/`](../.claude/rules) set the code style, [`.claude/skills/`](../.claude/skills) hold repeatable procedures |
| Linters and types | ESLint, Stylelint with a BEM pattern, `tsc` for every package; domain models exist once, in `@o-servus/shared` |
| Data validator | checks units, exercises and lexicon; the generator writes nothing that fails it |
| Contrast and axe | the colour pairs listed in `scripts/check-contrast.mjs` and every page spec |
| Privacy test | fails when the code stores or loads something the privacy page does not mention |
| CI | runs all of this on `dev`, `main` and pull requests, plus end-to-end tests of the API against PostgreSQL and a smoke test of its Docker image; the deploy waits for it |
| Independent review | one reviewer per branch who did not write it |

## What the reviews found

Test counts say little about quality. Most of the bugs below passed the tests of their authors. The reviewer finds weak tests by removing a fix and watching whether anything fails.

| Wave | Work | Examples of what the review caught before the merge |
|---|---|---|
| 1 | runners, content pipeline, CI, storage: four parallel lanes, two rejected at first | "Reset day" cleared the progress but not the runners ([`3c643dd`](https://github.com/Hndsm1917/O-Servus/commit/3c643dd)); the generator could never write a day while the next one was missing ([`5c0dd8f`](https://github.com/Hndsm1917/O-Servus/commit/5c0dd8f)); `persistedSignal.update` could loop forever inside an effect ([`3ff0169`](https://github.com/Hndsm1917/O-Servus/commit/3ff0169)) |
| 2 | fixes found on screenshots, documentation | the trainer ran on a six-word prototype lexicon; hero text was invisible in the dark theme, and the first fix broke the high-contrast mode ([`dfdb8fd`](https://github.com/Hndsm1917/O-Servus/commit/dfdb8fd)); the first version of this page made claims the code did not support |
| 3 | content API | renumbering a course day broke the seed for good; an unseeded database answered with an empty list instead of an error; a stale lockfile would have stopped CI, the image and the deploy |
| 4 | redesign, legal pages, accessibility | one Enter too many erased the progress of the trainer; a correct answer turned incorrect after a change of language ([`c21e075`](https://github.com/Hndsm1917/O-Servus/commit/c21e075)); a second sign-up overwrote the first |
| Sprint `v0.3.0` | empty course, content admin | progress of the old course counted for the new one ([`78f5b7d`](https://github.com/Hndsm1917/O-Servus/commit/78f5b7d)); an edit was lost silently when the same word was open in two tabs |

The two bugs of wave 2 that neither tests nor review had caught were found on screenshots of the production build. Since then pages are also checked in a real browser.

## Limits and lessons

- **Same model family.** The reviewer and the authors are Claude models and may share blind spots. CI and the human are the independent layers.
- **Reviews are local.** Branches were reviewed and merged locally and logged in `drafts/checks.md`. Pull requests were not used, because the `gh` CLI was not available.
- **Start from the right branch.** In wave 1 worktrees started from a stale `main`. The task now names the base branch.
- **A write area is an instruction, not a lock.** The definitions limit the tools of an agent, not the paths. The review and `git diff` show whether an agent stayed in its area.
- **History can lose its evidence.** The API branch was rewritten before the merge, so some commits named in its review are not reachable from `dev`.
- **Docker is not installed on the development machine.** The image is built and tested only in CI.
- **The generator has not been reviewed against the real Claude API,** only against a mock.
- **Not checked by anyone yet:** VoiceOver and Safari.
- **Documents drift.** Written by different models at different times, they had two languages, three formats and claims about code that no longer existed. Since 2026-12-24 one [rule](../.claude/rules/documentation.md) covers them all.

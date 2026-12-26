---
description: Testing rules for O-Servus
paths: ["**/*.spec.ts", "**/*.e2e.ts", "scripts/*.test.mjs"]
trigger: always_on
---

# Testing rules

## Where

- Vitest for apps and packages (`pnpm test`), `*.spec.ts` next to the tested file.
- `node:test` for `scripts/` (`pnpm test:scripts`).
- End-to-end tests of the API in `apps/api/test` (`pnpm test:e2e`), see [`backend.md`](./backend.md).

## What

- Services: every public method, above all transformations of data.
- Utility functions: every branch.
- Components: behaviour a user can see, through the rendered page. Not the markup in detail.
- Pages and runners: `axeViolations(host)` from `src/testing/axe.ts`.
- Not Angular itself (routing, dependency injection). A provider that a page depends on comes from `appConfig`, so that a missing one breaks a test.

## How

- The title of a test states the behaviour, and a wrong behaviour makes it fail. Remove the fix once and see the test turn red.
- Test data are `const`s above `describe`.
- Spec files of the site share a worker. `src/testing/clean-storage.ts` empties `localStorage` and forgets unsaved changes after every test; anything else a test changes, it puts back itself.
- After a change wait with `await fixture.whenStable()`. The app has no zone.js, so `fakeAsync` and `tick` do not work. For timers use `vi.useFakeTimers()`, never a real delay.
- No `any`.

A feature without a test needs a reason in `progress.md`.

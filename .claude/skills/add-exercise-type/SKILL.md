---
name: add-exercise-type
description: Adds a new exercise type to O-Servus, from the shared model to the runner. Use when the course needs a type besides transform, gap-fill, multiple-choice, free-production, speaking and word-drill.
---

# New exercise type

Read [`docs/exercises-architecture.md`](../../../docs/exercises-architecture.md) first. A new type crosses several ownership areas, so the Orchestrator does it or splits it up.

## 1. Model

Add an interface with a literal `type` to `packages/shared/src/models/unit.model.ts` and put it into the union `Exercise`.

## 2. Data tools

- `scripts/validate-data.mjs`: `EXERCISE_TYPES`, `ALLOWED_KEYS`, `ALLOWED_ITEM_KEYS` and a case in the check of an exercise.
- `scripts/generate-exercises.mjs`: a variant in `buildExerciseSchema` and a sentence in the prompt.
- The tests of both scripts.

## 3. API

- A new migration that extends the `CHECK` constraint on `exercises.type`, with a working `down`. Existing migrations are not edited.
- The enum in `apps/api/src/common/openapi-schemas.ts`.

## 4. Runner

Folder: `apps/web/src/app/features/learning/units/exercises/exercise-<type>/`. Create the files with the skill `new-component`. If the type can be checked item by item, extend `ExerciseItems` instead of writing a runner.

Every runner has the same interface:

```typescript
readonly exercise = input.required<MyExercise>();
/** Persisted completion state; a true -> false flip (day reset) resets the runner. */
readonly done = input(false);
readonly completed = output<void>();
```

- `completed` fires once.
- The main button is never disabled. Pressed too early, it says what is missing.
- Course texts carry `appContentLang`, German carries `lang="de"`.
- A message that replaces the pressed button takes the focus (`appFocusOnRender`).

Then add a `@case` to the `@switch` in `unit-page.html` and the texts to `core/i18n/translations/`.

## 5. Tests

- a correct and an incorrect answer, `accepted[]` if the type has it
- `completed` fires exactly once
- a reset of the day clears the runner
- `axeViolations(host)` is empty

## 6. Finish

```bash
pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test && pnpm test:scripts && pnpm validate:data
DATABASE_URL=postgres:///o_servus_test pnpm test:e2e
```

Add the type to the table in `docs/exercises-architecture.md`.

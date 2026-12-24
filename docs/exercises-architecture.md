# Exercises

> **Status:** six types, runners, generator and validator are built; the course has no exercises until its words are entered · **Updated:** 2026-12-24

A **unit** is one day of the course: theory, a list of words and a set of exercises. Days are grouped into weeks. The types live in [`unit.model.ts`](../packages/shared/src/models/unit.model.ts).

## Exercise types

`Exercise` is a discriminated union on `type`. Every exercise has an `id` and `instructions`.

| Type | The learner | Completed when | Runner |
|---|---|---|---|
| `transform` | turns a stimulus into another form: *machen → gemacht* | every answer is correct | `ExerciseItems` |
| `gap-fill` | fills the gap in a sentence, with a hint | every answer is correct | `ExerciseItems` |
| `multiple-choice` | picks one option | every answer is correct | `ExerciseItems` |
| `speaking` | says sentences aloud and ticks a checklist | the whole checklist is ticked | `ExerciseSpeaking` |
| `free-production` | writes sentences and compares them with samples | there are at least `minSentences` | `ExerciseFreeProduction` |
| `word-drill` | trains gender or translation of the words of the day | the learner marks it as done | `WordsTrainer` |

The first three are checked by the code. Answers are compared without regard to case and extra spaces, and `accepted[]` holds further correct answers. Speaking and free production are a self-check: nothing judges them.

## Data

| File | Content | Written by |
|---|---|---|
| `units.json` | days: `id`, `day`, `week`, `title`, `grammarSummary`, `wordIds` | `pnpm content:export` |
| `exercises/<unit id>.json` | the exercises of one day | `pnpm gen:exercises` |

- `wordIds` point to ids in `lexicon.json`. Words are never copied into a unit.
- One file per day keeps loading lazy and diffs small.
- A day without a file is valid. The page then says that the exercises are coming.
- Exercise ids are unique across the course and start with the id of the unit.

In the database an exercise is a row with `unit_id`, `position`, `type` and `payload jsonb`, which holds everything except `id` and `type`.

## Progress

`UnitsProgressService` keeps the ids of completed exercises in `localStorage` under `o-servus-exercise-progress-en`. Every course has its own key, because exercise ids repeat between courses.

## Generator

```bash
pnpm gen:exercises -- --day 3 --dry-run   # print prompt and schema, no key needed
pnpm gen:exercises -- --day 3             # needs ANTHROPIC_API_KEY in .env
pnpm gen:exercises -- --day 3 --force     # overwrite an existing file
```

[`generate-exercises.mjs`](../scripts/generate-exercises.mjs) sends the theory and the words of one day to the Claude API with a JSON schema of the union, validates the answer and writes the file only if it is valid. The model comes from `ANTHROPIC_MODEL`. Structured outputs guarantee the shape and the validator the references. The German is checked by a person who reads the diff.

The schema in the script mirrors the shared model and is kept in step by hand.

## Validator

`pnpm validate:data` checks the shape of every unit and exercise, unknown keys, unique ids, the pairing of units and files, and that every word id exists. A unit without exercises is a warning, and an error with `--strict`. Words are checked by the same rules as in the admin ([`lexeme-rules.ts`](../apps/api/src/admin/lexeme-rules.ts)).

## Adding a type

A new type touches the model, both schemas in `scripts/`, the database constraint, a runner and the switch in `unit-page.html`. The steps are in the skill [`add-exercise-type`](../.claude/skills/add-exercise-type/SKILL.md).

## Not built yet

- AI feedback on free production; the design is in [architecture](./architecture.md#not-built-yet).
- Listening exercises and speech recognition.
- Showing the correct answer after a mistake.
- Exercises built from the words a learner gets wrong.

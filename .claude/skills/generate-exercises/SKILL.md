---
name: generate-exercises
description: Generates the exercises of one course day with the Claude API, validates them and prepares them for review. Use when a day needs exercises or existing ones must be replaced.
---

# Generate exercises

## Before

- The day exists in `apps/web/public/data/units.json` and its words in `lexicon.json`. Both come from the admin with `pnpm content:export`.
- `.env` has `ANTHROPIC_API_KEY`. Check that it is set, never print it. Without a key only `--dry-run` works.

## Steps

1. Look at the prompt: `pnpm gen:exercises -- --day N --dry-run`
2. Generate: `pnpm gen:exercises -- --day N`. `--force` overwrites an existing file. The script validates the answer and writes nothing that is invalid.
3. Check all data: `pnpm validate:data`
4. Read `git diff apps/web/public/data/exercises/`:
   - correct German: participles, articles, word order
   - only grammar that the theory of the day explains
   - natural sample answers in `free-production`
   - instructions and hints in English
5. List everything doubtful for the person who reviews the content.
6. Commit one day at a time after the review: `content(exercises): generate day N`
7. Record the day and the number of exercises in `progress.md`.

The model comes from `ANTHROPIC_MODEL`; the default is in `.env.example`. One run is one API call per day.

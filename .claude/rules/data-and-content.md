---
description: Rules for data files and content generation in O-Servus
paths: ["apps/web/public/data/**", "scripts/**", "packages/shared/**"]
trigger: always_on
---

# Data and content rules

## JSON files in `apps/web/public/data`

- `lexicon.json` and `units.json` are written by `pnpm content:export` from the release of the admin ([`docs/admin-design.md`](../../docs/admin-design.md)). Never edit them by hand.
- `exercises/<unit id>.json` is written by `pnpm gen:exercises -- --day N`. Never edit it by hand.
- Run `pnpm validate:data` after every change. It checks units, exercises and lexicon, not `roadmap.json`. An empty course is valid.

## Schemas

- The types are in `packages/shared`, their meaning in [`docs/exercises-architecture.md`](../../docs/exercises-architecture.md) and [`docs/lexicon-data-model.md`](../../docs/lexicon-data-model.md).
- A new field in JSON starts with the TypeScript interface.
- `wordIds` refer to ids in `lexicon.json`. The `dayIds` of a word and the `wordIds` of the days must agree. `pnpm validate:data` does not check this, `pnpm db:seed` stops with an error.
- The JSON schema of the generator and the validator mirror the models of `@o-servus/shared` and do not import them. Change them together.

## Generation with the Claude API

- `scripts/` use `@anthropic-ai/sdk` with structured outputs, one day per call.
- A person reads the git diff before generated content is committed.

## Secrets

- `ANTHROPIC_API_KEY` is only in `.env`, which git ignores. Values of environment variables are never logged.
- A new variable goes into `.env.example`, without a value if it is a secret.

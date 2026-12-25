# Architecture

> **Status:** site, admin and content API are built; accounts, server progress and AI at runtime are not · **Updated:** 2026-12-25

## Overview

```mermaid
flowchart LR
  subgraph Editor["Editor's computer"]
    Admin[apps/admin]
    Api[apps/api]
    Db[(PostgreSQL)]
    Gen[scripts/generate-exercises]
  end
  subgraph Repo["Git repository"]
    Json["apps/web/public/data<br/>lexicon, units, exercises, roadmap"]
  end
  subgraph Public["GitHub Pages"]
    Web[apps/web]
    Store[(localStorage)]
  end
  Admin -->|/api/admin| Api
  Api --> Db
  Db -->|pnpm content:export| Json
  Claude[Claude API] --> Gen
  Json -->|theory and words| Gen
  Gen -->|validated exercises| Json
  Json -->|build and deploy| Web
  Api -.->|"/api, when apiBaseUrl is set"| Web
  Web <--> Store
```

The public site is static. It needs neither the API nor the database, which today run only on the editor's computer and in CI.

| Package | Contains |
|---|---|
| `apps/web` | Landing, [learning area](#the-learning-area), legal pages, UI kit at `/style-guide` |
| `apps/admin` | Word list, word editor with preview, releases |
| `apps/api` | Public content endpoints and the admin module; see its [README](../apps/api/README.md) |
| `packages/shared` | Domain models used by all three apps |
| `packages/styles` | Design tokens, surfaces, components and fonts; see the [design system](./design-system.md) |
| `scripts` | Exercise generator, data validator, contrast check, check of the legal pages |

## The learning area

The menu follows the question of the learner, "what do I do now", and not the list of features.

| Address | Page |
|---|---|
| `/learning` | **Today**: one deck and one button. The other decks are folded below it |
| `/learning/words`, `/learning/words/lists` | **Words**: the lexicon and the own lists, two tabs of one section |
| `/learning/course`, `/learning/course/:day`, `/learning/course/map` | **Course**: days and roadmap. In the menu only when there is at least one day |
| `/learning/profile` | **Profile**: level, language of the menus, theme, contrast |
| `/learning/train/:kind/:id` | A training session, a screen without the menu. The deck is in the address (`playlist`, `day`, `level` or `filter`), and so is the mode when it is not translation (`?mode=gender`), so a reload opens the same words again |

`DecksService.next` decides what Today offers: first the words to repeat, then the deck that was opened last while something in it is left, then own lists, days, Austrian words and levels from the lowest. "Left" means new, answered wrong, or to be repeated today. When nothing is left, Today says on which day the next words come back. The addresses from before (`/learning/lexicon`, `/trainer`, `/playlists`, `/units`, `/roadmap`) redirect.

When the lexicon cannot be loaded, Today, the lexicon, the lists and a session say so, and own lists keep working. Today leaves out days that cannot be loaded, and their session says why it is empty. The pages of the course tell a failed load from a course without days and from a day that does not exist. The next page asks again.

An address without a page gets "Page not found", in the frame of the area it belongs to. `NOT_FOUND_ROUTE` is the last child of both layouts.

### Repetition by date

A right answer brings a word back after 1, 3, 7, 14 and 30 days, and every 30 days from then on. After a mistake the word is asked until it was right once, also after a reload, and comes back the next day. `repetition.ts` holds these rules as pure functions, `WordsProgressService` stores the result: per mode, by the id of the word, the number of right answers in a row (`step`) and the day on which the word is asked again (`due`).

- A word belongs to the learner and not to a deck. A right answer counts once a day, in whatever deck it is given.
- A day begins at four in the morning, local time, so that a session after a late shift belongs to the evening before. A page that stays open notices the new day.
- The words to repeat are a deck of their own (`filter/due`), one mode at a time. Today shows the number for every mode. It is put together when the session opens. Opening it does not change which deck Today continues with.
- A date further away than the step of the word allows comes from a clock that was wrong. Such a word is asked at once. One day more is accepted, because a journey to the west can bring back yesterday.
- Ids that no word has any more stay stored and are counted nowhere.
- `old-progress.ts` takes over the lists of known and missed words that `v0.3.0` stored without a date. Known words come back over seven days and not all on one.

## How content reaches the learner

1. A word is written in the admin as a draft and marked ready ([content admin](./admin-design.md)).
2. A **release** is an immutable snapshot of `lexicon.json` and `units.json`. Learners see releases only.
3. `pnpm content:export` writes the current release into `apps/web/public/data`. The next commit and deploy bring it to the public site.
4. Exercises are generated per day from the theory and the words of that day ([exercises](./exercises-architecture.md)). A person reads the diff before the commit.

`core/api/content-source` is the single place where the site reads content. With an empty `apiBaseUrl`, the default, it loads the static files. With an API configured it asks the API and falls back to the static files on a network error, a 5xx answer or a timeout of 8 seconds. A 4xx answer passes through, so an unknown day is "not found" and not a silent fallback.

`GET /api/lexicon`, `GET /api/units` and `GET /api/units/:unitId/exercises` return the same JSON values as the static files. Moving to the API therefore changes the source and no component.

## What the browser stores

Settings, playlists and progress live in `localStorage`, reached only through `persistedSignal` in `core/storage`. The privacy page lists every key, and `scripts/legal-pages.test.mjs` fails when code and page differ. The stored shapes are chosen so that they can move to a server unchanged.

A browser can be full or refuse to store anything. A change then stays in memory, and `allSaved` in `core/storage` turns false. Every page of the learning area, a training session and the editor of a list say so. `persistedSignal` keeps such changes and tries again after every successful write and whenever another tab changes the storage. For `shared` data it first takes over what the other tab stored and makes its own changes again on top of it. A list from a file is all or nothing: without room it is refused (`tryUpdate`).

A word list can come from a file: `word-list-file.ts` reads CSV (semicolon, comma or tab; UTF-8, UTF-16 or Windows-1252) and JSON in the browser, without a library and without a request. The first row names the columns in English or German; a word and a translation are enough. Every row that is skipped or not taken over completely is listed with its number, and so is every column that is not used. A file always becomes a new list and changes no other. The word lists and the progress of words are `shared` between tabs: a change starts from what is stored, not from what the tab once read. Workbooks (`.xlsx`) are refused with advice to save as CSV, because reading them would need a new dependency. The sample is `public/samples/word-list.csv`.

The page saves every list as such a file (`word-list-csv.ts`): UTF-8 with a byte order mark and semicolons, because a German Excel opens that by double click, with the names of the columns in the language of the menus. Words from the lexicon and unfinished rows are in it, rows without any text are not. The name of the list becomes the name of the file, without the characters that Windows does not allow and with at most 100 characters.

Loaded again, the file gives the same words; those from the lexicon become own words. Two marks make that possible (`word-list-cell.ts`). An apostrophe in front of a text means "take it as it is": a spreadsheet would calculate `=1+1`, and the reader would take a lone dash for an empty cell. A dash in the column of the article means "none", so that *die Eltern* does not become a feminine noun. Unfinished rows, texts over the limits of the reader, exact copies and files over 2000 words or 2 MB cannot be loaded again. The editor accepts them, and the page says so when it saves: it reads each file once before it reports success.

## Decisions

| Decision | Why | Turned down |
|---|---|---|
| One TypeScript monorepo | Site, admin and API share the models in `packages/shared`; a mismatch is a compile error | Separate repositories |
| NestJS | Dependency injection, modules and decorators work like in Angular | Fastify and Hono (no structure of their own), Express |
| PostgreSQL | The data is relational; `jsonb` holds the polymorphic exercises | A table per exercise type |
| Kysely, no ORM | The queries are simple, SQL stays visible, column names are checked by the compiler | Prisma, Drizzle, raw SQL with hand-written types |
| Migrations as a separate command | The app never changes the schema when it starts | Migrating on start |
| Static files as the default source | No infrastructure and no cost for a public demo; git keeps the content history | Serving the demo from the API |
| Fixed steps for the repetition of words | Easy to explain and to test | An adaptive algorithm (SM-2, FSRS), until there are real answers to tune it with |
| Own admin | Shows what a word lacks, checks it by the same rules as the build, publishes in releases | Notion as the source of content |
| Exercises generated offline | The API key cannot live in a browser, and a person reviews every exercise | Generation at runtime |
| Email and password with JWT for accounts (not built) | No dependency on another provider. The price is that hashing and recovery of passwords are our own responsibility | OAuth or magic links in the first version |
| No Kubernetes | One service and one database; a container on a platform or a server is enough | Managed cluster |

## Not built yet

The API was built ahead of need. It becomes necessary for the public product when at least one of these arrives:

1. accounts and progress on several devices;
2. AI feedback on free answers, because the key must stay on a server;
3. listening exercises with audio;
4. content that changes without a rebuild. The admin covers the editing part, but the API behind it is not deployed.

Design notes for the first two:

- **Progress.** Tables with composite keys `(user_id, lexeme_id, mode)` and `(user_id, exercise_id)`, which rule out duplicates. `localStorage` stays as an offline cache; on conflict the last write wins. For words the server stores `step` and `due`, as the browser does.
- **AI feedback.** `POST /api/exercises/:id/check` calls Claude with structured outputs. Every check is stored with its answer, verdict, model and token counts: this avoids paying twice for the same answer, shows the cost and gives the learner a history. A limit per user is required.

Deployment and its prerequisites are in [deployment](./deployment.md), multi-tenancy and voice in the [product requirements](./prd.md).

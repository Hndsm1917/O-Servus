# Progress

> **Updated:** 2026-12-25 by the Orchestrator · **Now:** sprint to `v0.3.0`, ten words for the demo and own word lists

Every agent reads this file at the start and updates its task at the end of a step. Rules of work are in [`AGENTS.md`](./AGENTS.md), reviews in [`drafts/checks.md`](./drafts/checks.md).

## State

| Part | State | Notes |
|---|---|---|
| Word trainer, decks, playlists, lexicon, roadmap | done | `apps/web/src/app/features/learning` |
| Course days and runners for six exercise types | done | progress in `localStorage` |
| Course data | ten words, no days | entered through the admin; the previous course is in the tag `v0.2.0` |
| Landing page | partly | English and German; the sign-up form is not connected (`signupsEndpoint` is empty) |
| Impressum, Datenschutz | done | describe a private, non-commercial project |
| Design system, accessibility | done | two surfaces, WCAG 2.2 AA as the target; VoiceOver and Safari not checked |
| Content API and admin API | done | not deployed |
| Admin app | done | needs the API and a local database; no login yet |
| Validator, exercise generator | done | the generator has not been reviewed against the real API |
| CI, demo on GitHub Pages | done | deploys from `main` |
| Documentation | done | in English and in one form |

## Sprint to v0.3.0

- [x] **0. Content reset.** The previous course and Notion are gone; empty pages explain themselves and lead to own word lists.
- [x] **1. Admin API.** Drafts, rules, releases, preview, export; seed and reset do not erase the editor's work.
- [x] **2. Admin app.** Word list with "what is missing" selections, editor with live preview, releases with a comparison. Styles moved to `packages/styles`. Tried in Chrome with the previous course of 210 words, from a new word to a release.
- [x] **Documentation for open source.** Every `.md` file in English and in one form ([rule](./.claude/rules/documentation.md)), checked against the code.
- [x] **3. Ten words for the demo** (`feat/demo-words`, waits for review): entered through the admin API and exported. The landing page no longer promises "short daily exercises".
- [ ] **4. Release:** merge into `main` and tag `v0.3.0`.

Moved behind the release: **course days,** archive, return to an earlier release. Before that a way to load only exercises into the database is needed, because after the first edit the seed does not run at all. No more words are entered either, until it is decided whether the word schema changes (see the decisions).

## Next: prototype for one occupation

Warehouse and dispatch work. The vocabulary itself is not part of this repository.

- [x] Load an own word list from a file: CSV or JSON, with a preview and the rows that cannot be used
- [x] Keep the example sentence and the Austrian mark for own words, and show both in the trainer
- [x] Edit the example and the Austrian mark of an own word on the page (`feat/own-word-lists`, waits for review)
- [x] Save a list to a file from the page (`feat/own-word-lists`, waits for review): CSV that can be loaded again
- [x] Show the article of a saved word in the list editor; it always showed "—" (`feat/own-word-lists`, waits for review)
- [ ] Try the trainer on a phone with one hand and a weak connection

## Next: accounts

Login and progress of a single learner belong here. Tenants, company roles, glossaries and reports are built in a private repository ([product requirements](./docs/prd.md#stages)).

- [ ] Login with email and password (JWT), move progress from `localStorage` to the API
- [ ] Connect the sign-up form. First: purpose, recipient and storage period in `privacy.ts`, and a consent checkbox (§ 174 TKG 2021)
- [ ] `POST /api/exercises/:id/check`: AI feedback on free answers

## Blockers

| Blocker | Affects | Way out |
|---|---|---|
| The word schema may change, and the words with it | course content, everything built on the word types | the owner tests the idea in another project; until then ten words are enough |
| No `ANTHROPIC_API_KEY` in CI or locally | generating exercises | `--dry-run` works; the owner runs the real generation |

## Waiting for a person

- [ ] Owner: read the ten words before the release. The landing page still promises "a clear path to the ÖIF exam" and "from A1 to C1", while there are no days and no roadmap
- [ ] Go through the site with VoiceOver and in Safari
- [ ] Save a word list and open it in Excel by double click, once with German and once with English regional settings: the semicolons may end up in one column there
- [ ] A native speaker reads the German text of the landing page
- [ ] Legal status, full address and trade licence, closer to the launch of the prototype

## Backlog

**Learning**

- [ ] Show the correct answer after a mistake
- [ ] Restore the state "completed" in runners for exercises finished in earlier sessions
- [ ] Deck of difficult words: a correct answer removes the word before the result is shown, and focus is lost after the last word (`decks.service.ts`)
- [ ] A failed load is not explained: the lexicon stays at "Loading…", days and roadmap are empty, and own word lists do not open without `lexicon.json`
- [ ] A day that does not exist: the tab says "Day 1" while the page says "Unit not found"
- [ ] German inside course texts is marked with the language of the course (hints, some roadmap topics)
- [ ] Placeholders and labels in the menu language inside fields with `lang="de"`
- [ ] Known and difficult words and finished exercises: two open tabs overwrite each other's progress (`words-progress.service.ts`; `persistedSignal` can do it right with `shared` and `update`)
- [ ] When the browser has no room, only loading a file says so. Words typed by hand are not saved then, and vanish without a message

**API**

- [ ] A release publishes whatever is ready at that moment. The page compares its list just before, a small gap stays: let `POST /api/admin/releases` take the state that was previewed and answer 409 if it is no longer true
- [ ] Homonyms: `(headword, part_of_speech)` is unique
- [ ] A release has one language, so translations into Hungarian or Romanian would not be served (`lexicon.repository.ts`)
- [ ] Rate limit before a public deployment
- [ ] `UnitsService` keeps the static copy taken during an outage until the page is reloaded; decide before the API is deployed

**Admin app**

- [ ] An example that was removed and typed again shows as a change with the same text before and after (only its id differs)

**Tooling**

- [ ] ESLint for `scripts/`
- [ ] `validate:data` does not compare `dayIds` with `wordIds`; a mismatch only stops `db:seed`
- [ ] Bring `.prettierrc` in line with the code (Prettier adds trailing commas now)
- [ ] Playwright smoke test (a new dependency)

## Decisions of the owner

| Date | Decision |
|---|---|
| 2026-12-23 | Kysely without an ORM; content API first, accounts later with email, password and JWT; no API deployment yet |
| 2026-12-23 | No commercial figures in the repository |
| 2026-12-24 | WCAG 2.2 AA. Landing and learning look different: the landing page is bright, learning is calm with petrol actions |
| 2026-12-24 | Early sign-up bonuses are off the site, the project is non-commercial for now |
| 2026-12-24 | The site names Oberösterreich (Upper Austria) as the location; the sentence about future prices stays |
| 2026-12-24 | Notion is dropped, words are entered in an own admin. The course language is English, others later |
| 2026-12-24 | Live voice is postponed until after the first company pilots: it was made for learners, and companies come first now |
| 2026-12-24 | Companies in Upper Austria are the first market. The B2B direction is a draft until companies confirm the need |
| 2026-12-24 | The first occupation is warehouse and dispatch work. Hungarian and Romanian come before Ukrainian and Russian |
| 2026-12-24 | This repository stays public under MIT as the prototype. The company part and everything sensitive go into a private repository |
| 2026-12-25 | Ten words are enough for `v0.3.0`; course days are no condition for the release |
| 2026-12-25 | The word schema may be replaced after a test in another project. Then the words are removed once more and all parts change. Own word lists in the browser have to survive that |
| 2026-12-25 | Phones get an application of their own, probably in Flutter. A word list inside a link was turned down for that |

## Finished

| Release or wave | Date | Content |
|---|---|---|
| Phases 0–2 | until 2026-12-10 | agent setup, units and runners, monorepo |
| Waves 0–2, `v0.1.0` | 2026-12-23 | shared models, runner tests, validator and generator, storage helper, CI, Pages demo, documentation |
| Wave 3 | 2026-12-23 | `apps/api`: content API, seed, Docker image, API job in CI |
| Wave 4, `v0.2.0` | 2026-12-24 | redesign with two surfaces, new landing page, legal pages, accessibility |

Details are in the git history, in [`docs/ai-workflow.md`](./docs/ai-workflow.md) and in the [review log](./drafts/checks.md).

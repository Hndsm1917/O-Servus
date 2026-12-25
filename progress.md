# Progress

> **Updated:** 2026-12-25 by the Orchestrator · **Now:** sprint to `v0.4.0`, tasks 1 to 4 are in `dev`, next the test on a real phone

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

## Sprint to v0.4.0

**Goal:** a learner opens the site on a phone every day for two weeks and always finds the right words to repeat. **Target:** 2027-01-06.

In `v0.3.0` a word marked as known never comes back. After two days with a short list there is nothing left to do. The sprint closes that gap and makes sure that nothing gets lost on the way.

| # | Task | State | Done when |
|---|---|---|---|
| 1 | **New structure of the learning area** | done | in `dev`, reviewed: Today, Words, Course, Profile, a session without the menu ([architecture](./docs/architecture.md#the-learning-area)) |
| 2 | **Repetition by date** | done | in `dev`, reviewed ([rules](./docs/architecture.md#repetition-by-date)). A right answer brings the word back after 1, 3, 7, 14 and 30 days, a wrong one tomorrow; Today says how many words are due and offers them first; progress stored by `v0.3.0` is taken over; two open tabs no longer overwrite each other's progress; specs move the calendar instead of waiting |
| 3 | **No own word is lost without a message** | done | in `dev`, reviewed ([rules](./docs/architecture.md#what-the-browser-stores)): when the browser has no room, the learning area says so, keeps the changes and saves them as soon as there is room, also when another tab made it |
| 4 | **Pages that explain themselves** | done | in `dev`, reviewed: an unknown address has a "not found" page; days and roadmap say when they could not be loaded; the tab of a day that does not exist has the right name |
| 5 | **A real phone** | open | the owner learns on an iPhone and an Android phone on two days in a row, with one hand and a weak connection, once with VoiceOver; what stops them is fixed |
| 6 | **Promise of the landing page** | open | the owner decides about "From the first “Servus” to the exam": there are no course days, so the exam is out of reach for now |
| 7 | **Release** | open | independent review, both languages at 320 and 1280 px, lists and progress of `v0.3.0` open unchanged, the owner says yes |

**Order:** 2, then 3 and 4, then 5 on the finished state, 6 at any time. **If time runs out,** 4 and 6 move on; 2, 3 and 5 stay.

**Repetition does not wait for the word schema.** Progress is stored by the id of a word and the mode, not by its fields. If the words are replaced, the dates of own words stay, and those of removed words are ignored. The steps are fixed on purpose: easy to explain and to test. An adaptive algorithm (SM-2, FSRS) was turned down until there are real answers to tune it with.

**Not in this sprint:**

- The new word schema. The decision is expected by 2027-01-10, and the change gets a release of its own.
- Course days, accounts, a public API, audio, work without a network, the mobile app.

## Next: prototype for one occupation

Warehouse and dispatch work. The vocabulary itself is not part of this repository.

- [x] Load an own word list from a file: CSV or JSON, with a preview and the rows that cannot be used
- [x] Keep the example sentence and the Austrian mark for own words, and show both in the trainer
- [x] Edit the example and the Austrian mark of an own word on the page
- [x] Save a list to a file from the page: CSV that can be loaded again
- [x] Show the article of a saved word in the list editor; it always showed "—"

## Later: course content

Waits for the decision about the word schema. No more words are entered until then.

- [ ] Course days. First a way to load only exercises into the database: after the first edit in the admin the seed does not run at all
- [ ] Archive for words, return to an earlier release

## Next: accounts

Login and progress of a single learner belong here. Tenants, company roles, glossaries and reports are built in a private repository ([product requirements](./docs/prd.md#stages)).

- [ ] Login with email and password (JWT), move progress from `localStorage` to the API
- [ ] Connect the sign-up form. First: purpose, recipient and storage period in `privacy.ts`, and a consent checkbox (§ 174 TKG 2021)
- [ ] `POST /api/exercises/:id/check`: AI feedback on free answers

## Blockers

| Blocker | Affects | Way out |
|---|---|---|
| The word schema may change, and the words with it | course content, everything built on the word types | a test shows first how vocabulary is best presented; until then ten words are enough |
| No `ANTHROPIC_API_KEY` in CI or locally | generating exercises | `--dry-run` works; the owner runs the real generation |

## Waiting for a person

- [ ] Learn on a real phone, with VoiceOver and in Safari (task 5 of the sprint)
- [ ] Save a word list and open it in Excel by double click, once with German and once with English regional settings: the semicolons may end up in one column there
- [ ] A native speaker reads the German text of the landing page
- [ ] Legal status, full address and trade licence, closer to the launch of the prototype

## Backlog

**Learning**

- [ ] Show the correct answer after a mistake
- [ ] Restore the state "completed" in runners for exercises finished in earlier sessions
- [ ] German inside course texts is marked with the language of the course (hints, some roadmap topics)
- [ ] Placeholders and labels in the menu language inside fields with `lang="de"`
- [ ] Safari deletes what a site stored when nobody opened the site for seven days of using the browser. Own word lists are affected; saving them as files helps, and so might `navigator.storage.persist()`
- [ ] A list document that cannot be read is replaced by an empty one with the next change. Keep a copy before the word schema changes
- [ ] A page whose code cannot be loaded (weak connection, new release while the site is open) does not open, and nothing says so. An address with an outlet, such as `/nowhere(x:y)`, stays blank for the same reason: errors of the router are not handled
- [ ] Finished exercises: two open tabs overwrite each other's progress (`persistedSignal` can do it right with `shared` and `update`)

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
| 2026-12-25 | The word schema may be replaced after a test of how vocabulary is best presented. Then the words are removed once more and all parts change. Own word lists in the browser have to survive that |
| 2026-12-25 | One learning app for private learners and staff of companies, with different content; a company gets a cabinet of its own, configured and not generated per customer. It is built in the private repository |
| 2026-12-25 | Phones get an application of their own, probably in Flutter. A word list inside a link was turned down for that |

## Finished

| Release or wave | Date | Content |
|---|---|---|
| Phases 0–2 | until 2026-12-10 | agent setup, units and runners, monorepo |
| Waves 0–2, `v0.1.0` | 2026-12-23 | shared models, runner tests, validator and generator, storage helper, CI, Pages demo, documentation |
| Wave 3 | 2026-12-23 | `apps/api`: content API, seed, Docker image, API job in CI |
| Wave 4, `v0.2.0` | 2026-12-24 | redesign with two surfaces, new landing page, legal pages, accessibility |
| `v0.3.0` | 2026-12-25 | English course with ten words, content admin, own word lists from and to a file, documentation in English |

Details are in the git history, in [`docs/ai-workflow.md`](./docs/ai-workflow.md) and in the [review log](./drafts/checks.md).

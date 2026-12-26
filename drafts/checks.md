# Review log

Written by the `reviewer` agent only; authors add the commit that fixes a finding. How reviews work: [`docs/ai-workflow.md`](../docs/ai-workflow.md).

> Entries up to 2026-12-24 were condensed and translated from Russian on 2026-12-24. The verbatim log with every finding, line number and measurement is kept in git: [`drafts/checks.md` at `dfd1e07`](https://github.com/Hndsm1917/O-Servus/blob/dfd1e07/drafts/checks.md).

## Format

```markdown
### YYYY-MM-DD · VERDICT · What was reviewed (`branch` @ commit)

| Finding | Severity | Fixed in |
|---|---|---|
| `path/to/file.ts:12`: input or state, and the wrong result | blocker / important / minor | commit, "backlog" or "open" |

**Verdict:** may it be merged, and after which fixes.
**Checked:** commands and scenarios. **Not checked:** what is left.
```

- **APPROVED:** merge. **WARNINGS:** merge after the named fixes, no second full review. **REJECTED:** the author fixes, the reviewer checks again.
- *Blocker* stops the merge, *important* is fixed before or right after it, *minor* may go to the backlog.
- New entries go to the end.

## Overview

| Date | Work | Branch | First verdict | Final |
|---|---|---|---|---|
| 2026-12-23 | Wave 1 C: CI and Pages deploy | `chore/ci-and-deploy` | WARNINGS | merged after fixes |
| 2026-12-23 | Wave 1 D: storage and service tests | `refactor/storage-and-tests` | WARNINGS | merged after fixes |
| 2026-12-23 | Wave 1 A: exercise runners | `feat/exercise-runners-hardening` | REJECTED | merged after second review |
| 2026-12-23 | Wave 1 B: content pipeline | `feat/content-pipeline` | REJECTED | merged after second review |
| 2026-12-23 | Wave 2 F: lexicon built from words | `fix/lexicon-from-words` | WARNINGS | merged after fixes |
| 2026-12-23 | Wave 2 G: landing in the dark theme | `fix/landing-dark-theme` | REJECTED | APPROVED |
| 2026-12-23 | Wave 2 E: README and AI workflow | `docs/readme-and-workflow` | REJECTED | merged after second review |
| 2026-12-23 | Wave 3 I: site reads from the API | `feat/web-api-source` | WARNINGS | merged after fixes |
| 2026-12-23 | Wave 3 H: content API | `feat/api-content` | WARNINGS | REJECTED on second review (lockfile), merged after the fix |
| 2026-12-23 | Wave 3 K: API job in CI | `chore/ci-api` | REJECTED | APPROVED |
| 2026-12-23 | Wave 3 L: backend documentation | `docs/backend` | WARNINGS | merged after fixes |
| 2026-12-24 | Wave 4 T: landing redesign | `feat/landing-redesign` | WARNINGS | merged after fixes |
| 2026-12-24 | Wave 4 U: learning redesign | `feat/learning-redesign` | REJECTED | APPROVED |
| 2026-12-24 | Wave 4 V, X: landing copy, legal pages | `feat/landing-copy` | WARNINGS | merged after fixes |
| 2026-12-24 | Wave 4 W: accessibility | `feat/accessibility-pass` | WARNINGS | merged after fixes |
| 2026-12-24 | `v0.3.0` step 0: content reset | `feat/content-reset` | WARNINGS | APPROVED |
| 2026-12-24 | `v0.3.0` step 1: admin API | `feat/admin-api` | REJECTED | WARNINGS, merged after fixes |
| 2026-12-24 | `v0.3.0` step 2: admin app | `feat/admin-app` | REJECTED | WARNINGS, merged after fixes |
| 2026-12-24 | Documentation for open source | `docs/open-source` | WARNINGS | merged after fixes |
| 2026-12-24 | Word list from a file | `feat/word-list-import` | REJECTED | WARNINGS on second review, merged after fixes |
| 2026-12-25 | Saving and editing word lists, ten demo words | `feat/own-word-lists`, `feat/demo-words` | WARNINGS | merged after fixes |
| 2026-12-25 | New structure of the learning area | `feat/learning-structure` | WARNINGS | merged after fixes |
| 2026-12-25 | Repetition of words by date | `feat/repetition` | WARNINGS | merged after fixes |
| 2026-12-25 | What failed is said: saving, loading, unknown addresses | `feat/say-what-failed` | WARNINGS | merged after fixes |

## Wave 1

### 2026-12-23 · WARNINGS · CI and Pages deploy (`chore/ci-and-deploy`)

| Finding | Severity | Fixed in |
|---|---|---|
| The deploy did not depend on CI: a commit with failing tests would have been published | important | e9363d7 |
| `pages: write` and `id-token: write` were given to the whole workflow, the install step included | minor | e9363d7 |
| Base path taken from the repository name breaks on a custom domain | minor | e9363d7 |
| Runs of `main` and `dev` cancelled each other, so commits stayed without a status | minor | e9363d7 |

**Verdict:** merge.

### 2026-12-23 · WARNINGS · `persistedSignal` and service tests (`refactor/storage-and-tests`)

| Finding | Severity | Fixed in |
|---|---|---|
| `persistedSignal.update` read the value with tracking: inside an `effect` it could loop forever | important | 3ff0169, 166073e |
| No specs for the promise that nothing is written at startup and old formats stay readable | minor | 2de94a4, 928bf06 |
| Specs left the locale behind and depended on their order | minor | 2de94a4, 928bf06 |

**Verdict:** merge. Keys, formats and fallbacks of all seven services were compared line by line and are unchanged.

### 2026-12-23 · REJECTED, then merged · Exercise runners (`feat/exercise-runners-hardening`)

| Finding | Severity | Fixed in |
|---|---|---|
| "Reset day" cleared the progress but not the runners: the day could not be repeated without a reload | blocker | 3c643dd |
| The author's test stayed green when the fix was removed | blocker | 0ef1112 |
| The reset button removed itself and focus fell to `body` | important | 2670e22 |
| Every load error was shown as "coming soon", not only a 404 | important | c14be92 |
| An unknown exercise type rendered an empty card; the summary of the previous day could flash; reset of free production untested | minor | 2670e22, 80538f6 |

**Verdict:** merge after the second review. An exercise completed in an earlier session opens as not done, as before; backlog.

### 2026-12-23 · REJECTED, then merged · Content pipeline (`feat/content-pipeline`)

| Finding | Severity | Fixed in |
|---|---|---|
| The generator validated the whole course before writing, so day 16 could never be generated while day 17 was missing | blocker | 5c0dd8f |
| The Notion sync cut relations at 25 entries; day 7 has 105 words | blocker | 4023115, 95f461b |
| Weeks of 5 days instead of 7, nested blocks ignored, `units.json` written without validation | important | 4023115 |
| The validator crashed on `null` and let unknown keys pass | important | e96d900 |
| No `minItems` in the schema, main flow without tests | important | 5c0dd8f |

**Verdict:** merge after the second review. **Not checked:** calls to the real Anthropic and Notion APIs.

## Wave 2

Before the README was written, screenshots of the production build showed two bugs that neither tests nor reviews had caught: the trainer ran on a prototype lexicon of six words, and the hero heading was almost invisible in the dark theme (1.59:1). Lanes F and G fixed them.

### 2026-12-23 · WARNINGS · Lexicon built from the words (`fix/lexicon-from-words`)

| Finding | Severity | Fixed in |
|---|---|---|
| Translations in two languages: 204 Russian, 6 English | important | 81f1147, 8f33b70, 547618e |
| A hand-written word without examples was overwritten on the second run; its days were not derived | important | 81f1147, 8f33b70, 547618e |
| *Morgen* (noun) and *morgen* (adverb) collided; `level`, `kind` and `partOfSpeech` not validated | minor | 81f1147, 547618e |

**Verdict:** merge. The decks have words again in the production build.

### 2026-12-23 · REJECTED, then APPROVED · Landing in the dark theme (`fix/landing-dark-theme`)

| Finding | Severity | Fixed in |
|---|---|---|
| New regression: card text had the colour of its background in the high-contrast mode (1.00:1 and 1.17:1) | blocker | addc5a7 |
| The same root cause outside the landing page: a card inherited the colour of its section | important | f03bf8c |
| Error text 2.48:1 and an invisible button border in dark high contrast | minor | 240af00 |

**Verdict:** merge. Measured on computed styles and screenshots in all four modes; card text is now 17.92:1.

### 2026-12-23 · REJECTED, then merged · README and AI workflow (`docs/readme-and-workflow`)

| Finding | Severity | Fixed in |
|---|---|---|
| Claims the code did not support: working day decks, a type check in every package, a validator for every file | important | 01a879c, aae357b, b564134 |
| "Developed by a team of agents" was overstated; one bug was described the wrong way round | important | aae357b, b61511e |
| Rules still taught direct access to `localStorage` | important | b564134 |
| Prices and margins in a public document | important, decision of the owner | e71c2fe |

**Verdict:** merge after the second review.

## Wave 3

### 2026-12-23 · WARNINGS · Site reads content from the API (`feat/web-api-source`)

| Finding | Severity | Fixed in |
|---|---|---|
| One missing exercise file left the whole roadmap empty (older than the branch) | important | c36a950 |
| No timeout: a hanging API gave neither an error nor the fallback | minor | c36a950 |

**Verdict:** merge. Without an API the pages render from static files with one warning in the console.

### 2026-12-23 · WARNINGS, REJECTED, then merged · Content API (`feat/api-content`)

| Finding | Severity | Fixed in |
|---|---|---|
| Renumbering a course day made every later seed fail; the relation of days and words was stored twice | important | 134a731, a8034f2 |
| An unseeded database answered `200 []`, so the site would have shown an empty course | important | 134a731, a8034f2 |
| No `.dockerignore`: local `node_modules` and `.env` reached the build context | important | 134a731, a8034f2 |
| `pnpm-lock.yaml` did not match the manifest: the frozen install would have failed in CI, image and deploy | blocker (second review) | 5866a02, 6323603, 4fa6f4e |
| Connection errors answered 500, malformed input on an unseeded database 503 instead of 400, no common snapshot, no helmet, no response schemas | minor | 134a731 to 4fa6f4e |
| Homonyms such as two *die Bank* are impossible | minor | backlog |

**Verdict:** merge after the lockfile fix. The branch was rewritten before the merge, so some of these commits are not reachable from `dev`; the Orchestrator compared the reviewed and the final version by hand and ran all checks again (e2e 58 of 58).

### 2026-12-23 · REJECTED, then APPROVED · API job in CI (`chore/ci-api` @ f8ffbd8)

| Finding | Severity | Fixed in |
|---|---|---|
| `CORS_ORIGINS` was set for the whole job and broke the e2e run every time | blocker | f8ffbd8 |
| No buildx, so the image cache could not be exported | blocker | f8ffbd8 |
| The Pages deploy would have waited for PostgreSQL and Docker | important | f8ffbd8 |
| The smoke test waited 60 s after a crash; two jobs shared one cache key | minor | f8ffbd8, d587e94 |

**Verdict:** merge. **Not checked locally:** the image itself (no Docker on the machine). It was confirmed later by [run 51421608390](https://github.com/Hndsm1917/O-Servus/actions/runs/51421608390).

### 2026-12-23 · WARNINGS · Backend documentation (`docs/backend`)

Eight text findings: outdated remarks, an incomplete list of places for SQL, a contradiction to the owner's decision about login, and a setup step that overwrote an existing `.env`. All fixed in 886a205.

**Verdict:** merge. The setup from the README was followed word for word on a fresh database.

## Wave 4

### 2026-12-24 · WARNINGS · Landing redesign (`feat/landing-redesign` @ c32cce8)

| Finding | Severity | Fixed in |
|---|---|---|
| A form error stayed silent for screen readers when the focus was already in the field | important | 106634a |
| Enter on an answer disabled the options and focus fell to `body` | important | 106634a |
| Leaving the page while the form was sending caused an unhandled error | important | 106634a |
| Uneven rows between 960 and 1279px; tests blind to missing `aria-live` and `lang`; a group without its question | minor | 106634a |

**Verdict:** merge after the first two. **Checked:** all themes, forced colours, 320–2560px in Chromium.

### 2026-12-24 · REJECTED, then APPROVED · Learning redesign (`feat/learning-redesign` @ 83087e8, a7d4540)

| Finding | Severity | Fixed in |
|---|---|---|
| After the last word focus moved to "Reset progress": one Enter too many erased the known words of the mode | blocker | a7d4540 |
| Holding Enter marked ten words as known in 0.8 s | important | a7d4540 |
| The side panel closed when text was selected and the mouse released outside | important | a7d4540 |
| Hints in the language of the course were marked as German | important | a7d4540 |
| "Back" lost the reading position; deleting a word lost the focus; a repeated result was not announced | important | a7d4540 |
| Tests stayed green with "known" and "missed" swapped | minor | a7d4540 and after the verdict |
| The deck of difficult words removes a word before its result is shown | minor | backlog |

**Verdict:** merge. Every fix was repeated in Chromium.

### 2026-12-24 · WARNINGS · Landing copy, Impressum and Datenschutz (`feat/landing-copy` @ fb96782)

| Finding | Severity | Fixed in |
|---|---|---|
| A correct answer in the quiz turned incorrect after a change of language | important | c21e075 |
| An empty live region was hidden, so its first message could go unheard | important | c21e075 |
| A second sign-up with the same address replaced the first one | important | c21e075 |
| The privacy test missed cookies, `sessionStorage`, foreign hosts and several kinds of keys | important | c21e075 |
| No timeout for sending, two inexact statements in the privacy text, a link that reloaded the site, a raw colour | minor | c21e075 |

**Verdict:** merge after the first three. 17 deliberate violations now fail the privacy test. **Not checked:** VoiceOver, Safari, Firefox, and whether the legal texts are complete.

### 2026-12-24 · WARNINGS · Page titles, focus, course language (`feat/accessibility-pass` @ 06b5fe7)

| Finding | Severity | Fixed in |
|---|---|---|
| The learner's own words were marked with the language of the course | important | 5164ffe |
| Two breakages passed all 251 tests: titles without their provider, a text field without a name | important | 5164ffe |
| "Back" to an address with an anchor lost the focus; the live region kept the old language | minor | 5164ffe |
| German inside course texts is marked with the language of the course | minor | backlog |
| Placeholders in the menu language inside fields marked as German | minor | backlog |

**Verdict:** merge and release `v0.2.0`. **Not checked:** VoiceOver, Safari, Firefox, 200 % and 400 % zoom, the real deploy.

## Sprint v0.3.0

### 2026-12-24 · WARNINGS, then APPROVED · Previous course and Notion removed (`feat/content-reset` @ f42be67, 78f5b7d)

| Finding | Severity | Fixed in |
|---|---|---|
| Progress of the old course counted for the new one, because the exercise ids repeat | important | 78f5b7d, 932349c |
| No test told "the course is empty" from "still loading" | minor | 78f5b7d |
| "Unit not found" had no heading | minor | 78f5b7d; the tab title is in the backlog |
| A failed load is not explained, and own word lists do not open either | minor | backlog |
| The first screen promises daily exercises that do not exist now | minor | open, decision of the owner |

**Verdict:** merge into `dev`.

### 2026-12-24 · REJECTED, then WARNINGS · Admin API, releases, export (`feat/admin-api` @ e87f604, 79383d3)

| Finding | Severity | Fixed in |
|---|---|---|
| The version number started over with every draft: an old tab overwrote newer work without a message | blocker | b57a860 |
| Mutations that passed all tests: lost verb forms, erased translations, no common lock | important | b57a860 |
| After `db:migrate:down --force` the next step back deleted the words without asking | minor | b57a860 |
| The export could leave a new lexicon next to old units; control characters gave 500; invisible characters hid duplicates | minor | b57a860 |
| Before the first release a ready word was visible at once | minor | b57a860 |
| *Second review:* with the edit marker but no release, words could neither be published nor exported | important | e1bce25 |
| *Second review:* the advice before `--force` hid that drafts are not exported | important | e1bce25 |
| *Second review:* a lost idle connection ended the API process; control characters in media addresses gave 500 | minor | e1bce25 |

**Verdict:** merge. **Checked:** 210 words opened, saved and marked ready without a change; 727 random actions from five tabs without a lost edit; access from other origins and hosts refused; not started in production. **Not checked:** PostgreSQL 17, the Docker image, the run on GitHub. The last fixes (e1bce25, 932349c) had no further review.

### 2026-12-24 · REJECTED, then WARNINGS · Admin app and shared styles (`feat/admin-app` @ 01057ad, aebf066)

| Finding | Severity | Fixed in |
|---|---|---|
| `apps/api/Dockerfile` did not copy the manifest of `packages/styles`: the image build failed | blocker | 271ecb4 |
| A release published more than the page showed when another tab made a word ready | important | aebf066; the gap that is left is in the backlog |
| "Not ready yet" had an empty list when only the API knew the duplicate | important | aebf066 |
| A pasted tab was refused with the advice to reload, which loses the text | important | aebf066 |
| "Load the current version" deleted typed text without asking, and with the API down as well | important | aebf066 |
| Browser "back" and "forward" did not move the focus | important | aebf066 |
| The preview showed verb forms in the order of the database | important | aebf066 |
| Lost focus after moving an example, scrolling to the top, wrong explanations, an empty word from an empty form, missing tests | minor | aebf066 |
| An identical example typed again shows as a change | minor | backlog |
| *Second review:* a duplicate from another tab left "Mark as ready" in a dead end without a reason | important | 35a8ceb |
| *Second review:* a draft in another tab stopped a release, the cursor jumped after a pasted tab, messages for 403, 500 and an empty database, four mutations without a test | minor | 35a8ceb |

**Verdict:** merge after the important finding of the second review. **Checked:** in Chrome with the real API and PostgreSQL, both directions of the history, an API that is down or switched off; 101 previews were identical byte by byte; `lint`, `lint:styles`, `typecheck`, `test`, `test:scripts`, `validate:data`, both builds, 94 e2e tests; the steps of the Dockerfile by hand. **Not checked:** a real Docker build, other browsers, a screen reader, PostgreSQL 17, a course with several hundred words. The last fixes (35a8ceb) had no further review.

### 2026-12-24 · WARNINGS · Documentation for open source (`docs/open-source` @ d0fe608)

The reviewed commits were squashed into 13314ec before the first push.

| Finding | Severity | Fixed in |
|---|---|---|
| Commercial details in the design system, the product requirements and `progress.md` | important | 13314ec, moved out of the repository |
| The licence was not confirmed yet | important | confirmed by the owner on 2026-12-24 |
| `docs/prd.md` and `progress.md` disagreed on where login belongs | important | 13314ec |
| "Translations for `locale` are used" is wrong after the first edit: a release has one language | important | 13314ec, the feature is in the backlog |
| Deleting, archive and rollback in `docs/admin-design.md` did not match the code | minor | 13314ec |
| Lost in the rewrite: rules for `dayIds`, `content-source`, `app-course-empty`, tests of utilities | minor | 13314ec |
| "Restricted role" of the agents and "every pair of colour tokens" promised more than there is | minor | 13314ec |
| Every agent updates `progress.md`, so parallel branches conflict there | minor | open, known cost |

**Verdict:** merge after the important fixes, no second full review. **Checked:** facts against the code, old and new versions, links, anchors, front matter, `lint`, `typecheck`, `test:scripts`. **Not checked:** external links, how GitHub renders the diagrams, the condensed log sentence by sentence. The fixes had no further review.

### 2026-12-24 · REJECTED, then WARNINGS · Word list from a file (`feat/word-list-import` @ 4a4108c, second review @ 599111b)

| Finding | Severity | Fixed in |
|---|---|---|
| `playlists.service.ts:56`: a file loaded in one tab erased the lists made in another tab since, and the other way round | blocker | 599111b |
| `word-list-file.ts:137`: the delimiter was guessed from the first row only; a tab file that starts with `sehen⇥to see; to look` gave one wrong word and skipped the rest | important | 599111b |
| `word-list-file.ts:158`: two cells that start with a quotation mark swallowed all rows between them without a report | important | 599111b for word and translation, 5a67dc7 for every column |
| `word-list-file.ts:219, 230, 255`: cells beyond the named columns, unnamed columns and an example translation without an example were dropped without a report | important | 599111b |
| `word-list-file.ts:256`: any unknown text in the Austrian column meant yes; `Deutsch;Österreich;Englisch` marked "Tüte" as Austrian and lost "Sackerl" | important | 599111b |
| `word-list-file.ts:206, 217, 221`: unknown column names, keys of JSON and repeated headers became words; a wrong article hid a duplicate | minor | 599111b |
| `word-list-file.ts:207`: the `#separator:` lines of Anki got the file refused | minor | 599111b |
| `playlists-page.ts:64`: "List added" stayed after that list was deleted | minor | 599111b |
| `word-list-import.html:61, 106`: the encoding warning was outside the live region; a held Enter opened the drawer again | minor | 599111b |
| `word-list-import.html:26, 91`, `words-trainer.html:42, 51`: no `dir="auto"` for right-to-left translations; `accept` left out workbooks | minor | 599111b |
| `de.ts`: two unidiomatic or ambiguous sentences; `progress.md:39`: said that an export can be loaded again without a loss | minor | 599111b |
| Tests: 19 of 31 mutations survived; the drawer spec used real delays | minor | 599111b |
| *Second review:* `words-trainer.ts:110`: any change to a list in another tab replaced the current card and deleted the typed answer | important | 5a67dc7 |
| *Second review:* `word-list-file.ts:322`: rows swallowed by quotation marks in the example column and other columns were still not reported | important | 5a67dc7 |
| *Second review:* `word-list-file.ts:168, 243`: a file without names was refused when its first row contained a known name (`zurück;back`) | minor | 5a67dc7 |
| *Second review:* `word-list-file.ts:218`: columns that differ only in brackets were mixed up; `Beispiel (Englisch);Beispiel (Deutsch)` took the English sentence | minor | 5a67dc7 |
| *Second review:* `playlist-editor.html:1`: a list deleted in another tab closed the open editor without a word, and focus was lost | minor | 5a67dc7 |
| *Second review:* `persisted-signal.ts:64`: words typed while the storage is full vanish when another tab writes | minor | backlog |
| *Second review:* `word-list-file.ts:139, 154, 185, 299`: nested JSON values were dropped silently, HTML of Anki was loaded as text, a space before a quotation mark broke the cell, two different articles were not reported | minor | 5a67dc7 |
| *Second review:* `word-list-import.scss:31`: at 320 px the list of rows could end between two entries and hide that it goes on | minor | 5a67dc7, only reports of more than eight entries scroll by themselves |
| *Second review:* tests: 11 of 60 mutations survived, one of them harmless; the important one is the rollback to a stale document in `playlists.service.ts:62` | minor | 5a67dc7 |

**Verdict:** first not to be merged because of the blocker; then merge after the two important findings of the second review, no third review. The fixes in 5a67dc7 were checked by the author only.
**Checked:** lint, lint:styles, typecheck, test, test:scripts, validate:data and build, green in both reviews. More than 100 files through the parser, up to 2 MB. Production build in Chrome: two real tabs in both directions, a tab without `storage` events, an editor and a trainer open while another tab changes or deletes lists, full storage, a document of the version before, 2000 words, 320 px, keyboard, German and English; 200 % text, dark and high contrast in the first review only. Only GET requests for site files. **Not checked:** files saved by the real Excel, Google Sheets, LibreOffice, Anki and Quizlet, Safari, Firefox, phones, the native file picker, screen readers, the German texts by a native speaker, `test:e2e` (API unchanged).

### 2026-12-25 · WARNINGS · Own word lists as CSV, example editor, ten demo words (`feat/demo-words` @ 491c0d6, includes `feat/own-word-lists` @ b4ee64c)

| Finding | Severity | Fixed in |
|---|---|---|
| `word-list-file.ts:340`: an own word `die Eltern` without an article came back from a saved file as `Eltern` with the article `die`, without a remark; `die Semmel` with the article `die` lost its "die" | important | 0eca7a0 |
| `playlist-editor.html:64, 78, 91, 123, 139`: the new `maxLength` cut pasted text without a message; "… is NOT the same as a liqueur or a cider" became "… is NOT the same" | important | 0eca7a0 |
| `playlists-page.ts:91`: "File created" in green also for files that cannot be loaded again: 2001 words, a word of 130 characters, over 2 MB | minor | 0eca7a0 |
| `word-list-file.ts:387`: the apostrophe was taken off in files of others as well: `'-ung' als Endung` became `-ung' als Endung`; JSON and Anki files too | minor | 0eca7a0 |
| `word-list-file.ts:299`: of two rows `die Bank · bank` with different examples the second was dropped | minor | 0eca7a0 |
| `word-list-file.ts:385`: a plural or example `–` in an own word came back empty | minor | 0eca7a0 |
| `playlist-editor.html:130-142`: a translation of the example without an example is never shown in the trainer, and the editor did not say so | minor | 0eca7a0 |
| `playlists-page.ts:93`: the message counted empty and unfinished rows as words | minor | 0eca7a0 |
| `playlists-page.ts:89`: the name of the list is only in the file name and loses characters there; `docs/architecture.md` did not say so | minor | 7d8c19b, documented |
| `en.ts:282`, `de.ts:282`: "The trainer shows both with the answer" is true in one mode of three | minor | 0eca7a0 |
| `playlist-editor.ts:121`: "+" added no row while the focus was on the new checkbox | minor | 0eca7a0 |
| `en.ts:358`, `de.ts:358`: "ours are on the way" beside the button that opens ten words of ours | minor | 0eca7a0 |
| Comments that were no longer true in `playlist.model.ts:15` and `word-list-csv.ts:26`; the `lang` of the example field had no test | minor | 0eca7a0 |

**Verdict:** merge after the two important findings, no second full review. The fixes were checked by the author only: 60 000 random lists saved and loaded without a difference, 24 lines broken one at a time, and the production build in Chrome.
**Checked:** all project commands. 12 mutations, one survived. Saving and loading with quotes, separators, formulas, apostrophes, HTML, Arabic, Persian and emoji. Editor in Chrome: keyboard, names, focus, two tabs. All pages at 320 and 1280 px in both languages. The ten words against `lexeme-rules.ts`, and seeded into a database: the API returned exactly `lexicon.json`. Documents and the resolved merge conflict; no vocabulary of the pilot in the repository.
**Not checked:** Excel, LibreOffice and Numbers; with English regional settings Excel may put all columns into one. Safari, Firefox, a real phone, VoiceOver. The plural `die Sackerln`, which the trainer does not accept. `pnpm content:export` and `test:e2e`, because `apps/api` is unchanged.

### 2026-12-25 · WARNINGS · New structure of the learning area (`feat/learning-structure` @ b1d489f)

In `apps/web/src/app/features/learning` unless a path says otherwise.

| Finding | Severity | Fixed in |
|---|---|---|
| `words/trainer-page/trainer-page.html:38`: the list editor stands outside `data-surface="learning"`. Opened from a training session at 1280×800 it has text of 10.7 px (hints 8 px) instead of 16 px, the system font, red main buttons, and ignores the high contrast mode; the same editor on the page of the lists is right | important | 531c6fb |
| `words/trainer-page/trainer-page.ts:36`: the mode switch does not change the address. "Gender" chosen, page reloaded: the session is in "Translation" again, and the remembered deck is overwritten with that mode | important | 531c6fb |
| `words/trainer-page/trainer-page.html:28`: when `lexicon.json` cannot be loaded, `/learning/train/level/A1` says "These words are not here any more", `/train/filter/austrian` and a day say "No words fit this mode"; when `units.json` fails, a day is "not here any more". The page of the lists shows "0 words" for a list of lexicon words without a reason. `docs/architecture.md:58` says that the pages explain it | important | 531c6fb |
| `today/today-page/today-page.html:24`: after training A1 in the mode "Gender" the card says "Words you know: 0 / 7", the same deck below it "9 words · 5 known". The mode is not named anywhere on the page | important | 531c6fb |
| `layout/aside/aside.scss:7`: `overflow-y: auto` cuts off the focus ring in the bar below 60em. Of the frame only the vertical lines between two entries are left, one line for the last entry | important | 531c6fb |
| `words/trainer-page/trainer-page.html:38`: a list deleted in another tab closes the open editor without a word, and focus falls to `body`. This was fixed in 5a67dc7 and still works on the page of the lists | minor | 531c6fb |
| `layout/section-tabs/section-tabs.scss:10`, `layout/aside/aside.scss:76`: with forced colours the transparent borders become visible, so every tab and every entry of the bar has the line of the current page | minor | 531c6fb |
| `words/trainer-page/trainer-page.ts:62`: any change to a list in another tab writes the remembered deck anew. A forgotten tab with list A takes "Continue" away from list B, which is being trained and edited | minor | 531c6fb |
| `words/trainer-page/trainer-page.ts:36`: the mode is read once. From A1 two steps back to `/train/filter/hard?mode=gender`: the component is kept, the mode is "Translation", the page says "No words fit this mode" | minor | 531c6fb |
| `words/decks.service.ts:66`: own lists wait for `lexicon.json` and `units.json`. While one of them hangs, Today and an own list stay at "Loading…"; before, the lists were shown at once | minor | 531c6fb for lists; Today still waits for the days, or its suggestion would change under the finger |
| `words/decks.service.ts:54`: days that failed to load once stay away from Today until the page is reloaded, while the menu and the course show them | minor | 531c6fb |
| `lexicon/lexicon.service.ts:35`: the language is changed while the network is gone: the words that were already loaded disappear | minor | 531c6fb |
| `words/words-trainer/words-trainer.html:21`: all mistakes corrected, then browser Back or reload: "No words fit this mode" instead of saying that no mistakes are left | minor | 531c6fb |
| `today/today-page/today-page.html:50`: a level below every word of the lexicon and no own list: Today shows its heading and nothing else. Not possible with the ten words of today | minor | 531c6fb |
| `words/decks.service.ts:208`: `/learning/train/filter/constructor` throws and shows "function Object()" as the title. Only by a typed address | minor | 531c6fb |
| `layout/aside/aside.scss:68`: at 375 px and text of 200 % the four labels of the bar run into each other | minor | 531c6fb |
| `docs/design-system.md:49`: "one main action" per page, but every list has a primary button "Train"; `CLAUDE.md:27`: the example `selectedMode` is a `model` now | minor | 531c6fb; the example in `CLAUDE.md` is open |
| Tests: 9 of 39 mutations survived: no `data-surface`; every deck `untracked`; "Edit" on every deck; `ready` without the days; stored mode not checked; a missing deck remembered (`trainer-page.spec.ts:64` promises it); "Dark" without a function; topic of a day without `lang` | minor | 531c6fb |
| `core/i18n/content-lang.directive.spec.ts:98`, older than this branch: menus and course are both English, so a text without `appContentLang` inherits `en` from `<html>` and the test stays green. With German menus it turns red | minor | 531c6fb |
| Older than this branch: a list title of one long word makes the page of the lists 667 px wide at 320 px; `/learning/train`, like every unknown address, is a blank page | minor | 531c6fb; the blank page is in the backlog |

**Verdict:** merge after the five important findings, no second full review. The fixes were checked by the author only: the code was broken in 27 places one at a time, 18 new specs, and every finding tried again in Chrome on the production build. Lists in the format of `v0.2.0` stay readable, `Lexeme` is unchanged, no new dependency, the new key is on the privacy page.
**Checked:** lint, lint:styles, typecheck, test, test:scripts, validate:data, check:contrast and the three builds. Production build under `/O-Servus/` in Chrome, unknown paths answered with 404 as on GitHub Pages: old addresses with query and fragment, broken values of the new key, failing, hanging and returning files, two tabs, the deck of mistakes in all modes, keyboard from Today to the end of a deck, focus behind the bar at 320×256 and 640×320 (never covered), width at 320 and 640 px in both languages, forced colours, reduced motion, text of 200 %. axe in Chrome on ten views, light, dark and high contrast: only targets that the bar covers until the page is scrolled. The build with an API that is down, answers 404 or hangs. 39 mutations, all reverted.
**Not checked:** Safari, Firefox, a real phone, VoiceOver, a real Windows contrast theme, a deploy to GitHub Pages, the API with its database and `test:e2e` (`apps/api` is unchanged), course days with real content, the German texts by a native speaker.

### 2026-12-25 · WARNINGS · Repetition of words by date (`feat/repetition` @ 189cb32)

In `apps/web/src/app/features/learning` unless a path says otherwise. Every finding was reproduced unless it says "read".

| Finding | Severity | Fixed in |
|---|---|---|
| `words/words-progress.service.ts:54`, `words/trainer-page/trainer-page.ts:70`: a mistake made in the session "Repeat" falls out of it. `due` leaves out mistakes of today because they "stay in the deck they were made in", but here that deck is `due` itself. A word due in gender, answered wrong, "Next" (it is asked again), then a reload: "Nothing to repeat in this mode today." The same after switching to Plural and back. The same without a reload when the wrong answer is the first to notice a new day: the session goes on without the word and ends with "All done here for today. The next words come back in 14 days", while the word is stored as `{step: 0}` for today. `docs/architecture.md:62` promises that it stays until it was right once, and line 54 that a reload opens the same words | important | 8eda48b |
| `words/decks.service.ts:104`, `:124`: the same mistake as seen by Today. All words known in translation, one due word answered wrong in gender, "Back to Today": "Done for today. The next words come back in 3 days." There is a word to do now, and it comes back tomorrow. `next` looks at new and wrong words in translation and in the last deck only, `daysToNext` only at words that rest. In translation the word is still offered, but by its level and not by "Repeat" (read) | important | 8eda48b |
| `apps/web/src/app/core/i18n/content-lang.directive.spec.ts:107`, older than this branch (531c6fb): leaves `o-servus-locale` = `de` behind. Specs share a worker, so `aside.spec.ts` or `section-tabs.spec.ts` fail at random with "Wortlisten" instead of "Playlists": 3 of 7 full runs here, 4 of 22 on `dev`. With one worker and only this file and `aside.spec.ts`, 2 of 4 runs fail | important | 8eda48b |
| `words/words-progress.service.ts:92`: `daysToNext` counts words the mode cannot ask. The article of an own word is removed after it was learned in gender: Today says "The next words come back tomorrow", and tomorrow nothing comes. `modeWith` filters with `isEligible`, this does not | minor | 8eda48b |
| `today/today-page/today-page.html:26`: the number is that of one mode. One word due in translation, two in gender and two in plural: "Words to repeat today: 1". The others appear one mode after the other | minor | 8eda48b |
| `words/words-trainer/words-trainer.ts:133`, `words/words-trainer/words-trainer.html:152`: a finished session is left open overnight. The message that had the focus is replaced by the next word or by "Nothing to repeat", focus falls to `body`. The same after "Next" when the deck became empty with the new day | minor | 8eda48b |
| `words/repetition.ts:35`: only the longest step limits a date, not the step of the word. Clock three weeks ahead, one right and one wrong answer, clock corrected: both rest for 21 days, and "Hard ones" shows the mistake as one word but opens with "All done here for today". The other way round, a word learned for 30 days at 4:30 is due again at once when the clock goes back an hour (travel to the west) | minor | 8eda48b |
| `words/old-progress.ts:24`: a tab with `v0.3.0` stays open and stores its whole list again. Words that were reset in the new version since then are known again after the next start | minor | not fixed: the page of `v0.3.0` cannot be changed any more, and a word known again is better than progress lost. It ends when that tab is closed |
| `apps/web/src/app/features/legal/privacy.ts:47`: the entry also stores the words answered wrong. The text names only those the learner knows; the line about difficult words was removed (read) | minor | 8eda48b |
| `CLAUDE.md:59`: the example uses `wordsTrainer.allDone`, which this branch removes (read) | minor | 8eda48b, the text kept its name |
| Tests: 2 of 30 mutations survived: `modeWith` without `isEligible`, `inDays` always in English. No spec covers a mistake in "Repeat" followed by a reload, a change of the mode or a new day; `words-progress.service.spec.ts` ("leaves a mistake of today to the deck it was made in") fixes the behaviour of the first finding | minor | 8eda48b |

**Verdict:** merge after the first two findings, which have one cause, no second full review. No progress is lost in them: the word is offered again the next day. The flaky spec needs one line and should not wait, or the checks before a commit fail by chance. The fixes were checked by the author only: the code was broken in 21 places one at a time and every break was noticed, nine full runs of the specs were green, and the findings were tried again in Chrome on the production build.
**Checked:** lint, lint:styles, typecheck, test:scripts, validate:data, check:contrast and the three builds are green; `pnpm test` is green except for the flaky specs above. Dates: `learningDay` every 15 minutes from 2026-12-20 to 2029-01-10 and every step from 1200 days, in seven time zones, among them Vienna and zones that change the clocks at midnight: no error. Takeover: known, missed, both, broken and empty lists, repeated starts, newer answers kept, full storage (the old lists stay, but that visit starts at zero without a message; belongs to task 3 of the sprint). Production build in Chrome: takeover from the keys of `v0.3.0`; two tabs in one session (both answers stored, the other tab follows); overnight with a question, a half-typed plural, a revealed translation, a shown result and a finished deck: card and typed text stay; keyboard from Today into the session; no overflow of the finished states at 320 and 1280 px in both languages; no console errors. By specs and reading: one step a day in several decks, reset only for the words of the deck, removed words and words above the level counted nowhere, no empty deck and no circle in what Today offers. 30 mutations in a copy outside the repository.
**Not checked:** Safari, Firefox, a real phone, VoiceOver, axe in a browser (only the specs), light theme and high contrast, a real tab with the build of `v0.3.0` (its writes were imitated from its code), course days with real content, the German texts by a native speaker, `test:e2e` (`apps/api` is unchanged).

### 2026-12-25 · WARNINGS · What failed is said: saving, loading, unknown addresses (`feat/say-what-failed` @ 6dd7f3d)

In `apps/web/src/app/features/learning` unless a path says otherwise. Every finding was reproduced in Chrome on the production build unless it says "read".

| Finding | Severity | Fixed in |
|---|---|---|
| `apps/web/src/app/core/storage/persisted-signal.ts:79`: what is not saved yet is thrown away as soon as another tab writes. Storage full, "Regal", "Stapler" and "Palette" typed in the editor of tab A, "Your last changes are not saved". The advice is followed in tab B: the old list is deleted. The new list disappears from tab A at once, with "This playlist was deleted in another tab", which is not true. The next change is stored, the message goes, the three words are lost. The same with answers: three of them in tab A, one in tab B, three are gone. The mechanism is older (minor in the review of `feat/word-list-import`, but not in the backlog of `progress.md`). New is the advice that leads there, and the promise in the comment in line 21 and in `docs/architecture.md:88` that the next change that fits saves everything. After that event `saved` is also false although memory and storage are the same | important | 156f9fc |
| `words/playlist-editor/playlist-editor.scss:48`: the message covers the field that has the focus (WCAG 2.4.11). Only direct children of a row have `scroll-margin-top`. Shift+Tab at 320 px: the name of the list is covered to 100 % at 640 and 400 px of height, the example field to 100 % at 400 px, the translation of the example to 94 to 100 % at 256 px, in both languages. At 1280 px the name is covered to 84 %. It comes back into view with the first letter. `scroll-padding-top: 7em` on the drawer, tried in the page, left no field covered in ten combinations of size and language | important | 156f9fc |
| `words/trainer-page/trainer-page.html:46`, `apps/web/src/app/core/i18n/translations/en.ts:243` and `de.ts:243`: in a session the advice is wrong for answers. Three answers with a full storage, then an old list is deleted as advised: there is room now, but the answers stay in memory only. The page of the lists and Today say nothing about it, and closing the tab loses them. Saving lists as files does not help answers either. Back in a session, two answers in "Translation" are stored, and the message still says that the last changes are not, until a word in "Gender" is answered | important | 156f9fc |
| `words/old-progress.ts:32`, older than this branch: progress of `v0.3.0` cannot be taken over while the storage is full. All ten words known, then Today: "Words you know: 0 / 8" and no message. Nothing is lost, the old lists stay. The review of the repetition had left this to task 3 | minor | 156f9fc |
| `units/unit-page/unit-page.html:88`: a drill on a day and finished exercises are not saved either, and the day says "Completed" and "All exercises done. Well done!". `docs/architecture.md:88` names settings as the only thing that is stored without a message. There are no days at the moment | minor | 156f9fc |
| `words/playlists.service.ts:69`: storage blocked, a file is refused with "Your browser has no room for this list". After closing the drawer the page says "Your last changes are not saved" above "No playlists yet": the change was taken back, and there is nothing to save | minor | 156f9fc |
| `units/unit-page/unit-page.html:151`, `units/units-page/units-page.html:12`, `roadmap/roadmap-page/roadmap-page.html:12`: "could not be loaded" replaces "Loading…" without `role="status"` or `role="alert"`, so a screen reader that has read "Loading…" learns nothing (WCAG 4.1.3). The error of the exercises on the same page is an `alert`. The message about the lexicon has the same gap and is older (read) | minor | 156f9fc |
| `roadmap/roadmap.service.ts:42`: while the roadmap is asked for again, the old error stays. Failed once, second visit with a slow answer: "The roadmap could not be loaded" instead of "Loading…", with an API that hangs for eight seconds. The course says "Loading…" in the same case | minor | 156f9fc |
| `units/unit-page/unit-page.ts:144`: the title is renamed only when the day changes, but the route sets it on every navigation. `/learning/course/99`, then `#x` added in the address bar: "Day 99" above "Day not found". No link of the site does that | minor | 156f9fc |
| `apps/web/src/app/features/not-found/not-found-page/not-found-page.scss:12`: `:host-context([data-surface='landing'])` is the "if this is the landing page" that `.claude/rules/scss-bem.md` forbids in a component (read) | minor | 156f9fc |
| `apps/web/src/app/core/i18n/translations/types.ts:228`: the comment "In place of course content while there is none" now stands above `notFoundPage` and no longer above `courseEmpty` (read) | minor | 156f9fc |
| `apps/web/src/app/app.routes.ts:21`: an address with a named outlet, such as `/nowhere(x:y)`, is still a blank page with an error in the console. Older than this branch, and only by a typed address | minor | not fixed, in the backlog of `progress.md` |
| Tests: 6 of 24 mutations survived, one of them harmless (`catchError` of the exercises stream). Without a test: the title of a day while the days are loading or have failed, "Loading…" of the roadmap, `lexicon.retry()` on a day, the class that takes the empty message out of the layout. No spec has two tabs while one has unsaved changes | minor | 156f9fc |

**Verdict:** merge after the three important findings, no second full review. In one tab task 3 does what it promises: a new list stays in memory, deleting an old one saves it, and the message goes by itself. A way out for the first and the third finding together: keep the changes that could not be written, apply them again to what another tab has stored, and try all unsaved entries again when something was written or the page comes back into view. The fixes were checked by the author only: the code was broken in 20 places one at a time, every break was noticed by a spec or by the compiler, and the findings were tried again in Chrome on the production build, two tabs and the covered fields in seven combinations of size and language among them.
**Checked:** lint, lint:styles, typecheck, test (636 specs, 490 of them for the site), test:scripts, validate:data, check:contrast and the three builds, all green. Production build under `/O-Servus/` in Chrome with a storage filled to the last character and with a blocked one; unknown paths answered with 404 as on GitHub Pages. 53 addresses: the pages, the old addresses with query and fragment, deep and broken paths; no existing page is swallowed. Links of the landing frame on an unknown page, focus after a click and on the way back. The title and its announcement from a missing day to another page and back, in German, with days that arrive late or fail. `units.json`, `roadmap.json`, the lexicon and exercises failing, slow and coming back; the build with an API that hangs, answers 404 or 500 and returns; the scroll position on the way back. The message changes once for six key presses, and empty it leaves no gap. axe in Chrome on five views at 320 and 1280 px, light, dark and high contrast: only targets that the bar covers until the page is scrolled; no page is wider than the window. English and German texts are polite and correct except for the advice above. No new dependency, no new key.
**Not checked:** Safari, Firefox, a real phone with its keyboard on the screen, VoiceOver, forced colours, text of 200 %, a deploy to GitHub Pages, the API with its database and `test:e2e` (`apps/api` is unchanged), course days with real content, the German texts by a native speaker.

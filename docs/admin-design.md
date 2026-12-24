# Content admin

> **Status:** stages 0–2 are built; course days, archive and rollback come next · **Updated:** 2026-12-24

`apps/admin` is the place where the words of the course are written. Start it with `pnpm start:admin`. The endpoints are listed in the [API README](../apps/api/README.md). Comments in the code refer to the section numbers below.

Decisions of the owner (2026-12-24):

- Words are entered in an own admin. Notion is no longer a source.
- There is one editor, the owner.
- The fields of a word do not change. Editing a word means filling the fields that exist.
- Sign-ups from the landing page do not appear in the admin.
- The admin is an app of its own. How the services are split for deployment is decided later.

## 1. The problem

Words edited in JSON files hide their gaps. This is what 210 entries looked like that were kept without an admin:

| Missing | Entries |
|---|---|
| English translation | all 210 |
| Example sentence | 147 |
| Verb forms | 44 of 45 verbs |
| Genitive | 85 of 86 nouns |
| Comparative and superlative | 26 of 27 adjectives |
| Image, audio | all 210 |
| Standard German variant of Austrian words | 9 of 10 |

Nine of the ten Austrian words belonged to no course day, although the product promises exactly these words.

Hence the main principle: **the admin shows what is missing and makes it quick to fill in.** The form for a new word is only a part of that.

## 2. Screens

### 2.1. Words

A table with the word and its article, translation, level, part of speech, days, gaps and whether there is a draft.

- **Search** covers the German word, the translation and the example. `strasse` finds `Straße`, `uber` finds `über`.
- **Filters:** level, part of speech, day, Austrian.
- **Ready selections:** with mistakes, with unfinished changes, never ready, and one for each gap: translation, example, verb forms, genitive, degrees of comparison, standard German variant, course day.
- Filters live in the address of the page and survive a reload.

### 2.2. Word editor

A form on the left, a live preview of the lexicon card on the right.

| Block | Fields (all from the type `Lexeme`) |
|---|---|
| Basics | word or phrase, part of speech, level, translation |
| Noun | article, plural, genitive |
| Verb | six present forms, Präteritum, Partizip II, haben or sein, separable, irregular |
| Adjective | comparative, superlative |
| Austria | flag and the standard German variant |
| Examples | sentence, translation, order |
| Media | image, audio |
| Where it is used | course days, read only |

- Blocks depend on the part of speech: an adverb has no verb fields.
- **A draft may be incomplete** and never reaches the site. Required fields are checked by "Ready".
- **A duplicate** shows while typing, with a link to the existing word.
- **Plural.** An empty field means "has no plural" (*Milch*), so "Ready" asks to confirm it.
- After saving, "Next in selection" opens the next word, so verb forms can be filled one after another.
- Everything works from the keyboard. The level is WCAG 2.2 AA, as on the site.

### 2.3. Course days (stage 3)

The words of a day in order, added through the search and moved with the mouse or with "up" and "down" buttons (WCAG 2.5.7). Theory and exercises are read only at first: each of the six exercise types needs an editor of its own.

### 2.4. Releases

- **What changes on the site:** added, changed and removed words with before and after. Errors block the release, warnings do not.
- **Past releases** with note and date. Stage 3 adds "Restore".
- **The history of a word** comes from comparing releases. One editor needs no separate log.

## 3. Life of a word

```
draft ──► ready ──► release ──► on the site
            │
            └──► archive (gone from the next release, stage 3)
```

- **A word that was marked ready once cannot be deleted,** not even before its first release: exercises, playlists and progress may refer to its id. Only a new word that is still a draft can be thrown away. A word marked ready by mistake goes into the next release until the archive exists.
- **Archive (stage 3).** A word used in a day or an exercise cannot be archived, and the admin shows where it is used.
- An id never changes, even when the spelling is corrected.

| Error: "Ready" is refused | Warning |
|---|---|
| no word, part of speech, level or translation | no example |
| noun without an article | no verb forms, genitive, comparative or superlative |
| verb forms filled in part | Austrian word without a standard variant |
| example without a translation | word in no course day |
| the same word and part of speech exist already | word renamed while exercises keep the old spelling (stage 3) |

The rules live in one file, `apps/api/src/admin/lexeme-rules.ts`. The API checks drafts and releases with it, and `pnpm validate:data` checks the files before a commit. The admin app imports the same file through the alias `@o-servus/lexeme-rules`, so remarks appear while typing, but the API decides. The rules are not in `packages/shared`, because the compiled API takes only types from there.

## 4. How a change reaches the site

A **release** is an immutable snapshot: complete `lexicon.json` and `units.json` in one row with a number and a note. Rollback (stage 3) means making an older snapshot the current one. All the previous content took 324 KB, so keeping snapshots is cheap.

The same release has two readers:

1. **The static site.** `pnpm content:export` writes the release into `public/data`. Validation, commit, CI and deploy follow as usual. Git keeps the history of the content and is its backup.
2. **The API,** once it is deployed. The files stay as the fallback.

## 5. Implementation

**Database.** The word tables stay as they are. Service tables stand next to them:

| Table | Holds |
|---|---|
| `lexeme_drafts` | an unfinished edit as a whole (`jsonb`) |
| `lexeme_versions` | how often a word was changed; the number outlives the draft, so an old tab cannot overwrite newer work |
| `content_releases` | the snapshots |
| `lexeme_archive` | which words were removed and when (stage 3) |

A draft is kept apart because the word tables accept complete data only: a verb without one of its forms does not fit. "Ready" moves the draft into the word tables.

**API.** A module of its own under `/api/admin`. The public endpoints keep their format. The module is separate, so that it can become its own service.

**App.** `apps/admin` uses Angular and the design system with the surface `learning`. Visitors of the site never download its code. The preview copies the markup of `lexeme-detail` instead of importing it, because that component depends on the menu language and the drawer. A change to the card on the site needs the same change here.

**Seed.** `pnpm db:seed` deletes everything the JSON files do not have, which would erase the work of the editor. After the first edit in the admin it therefore refuses to run. Drafts and releases are not enough for this check: a word that is ready but not released leaves neither. The marker lives in `content_meta`. For the same reason `db:reset` and `db:migrate:down` need `--force`.

**Public API.** It serves the current release and not the word tables, otherwise a ready word would appear before its release. The first edit stores the original course as the release "Before the first edit", so this holds from the start.

## 6. Security

One editor on one computer needs no login. An API without a login must not be reachable by anyone else:

- the module is off by default and is switched on by an environment variable;
- with the admin on, the API listens on `127.0.0.1` only and answers only the page of the admin, so another page in the same browser is refused;
- in `production` the API does not start with the admin on.

A login, a second factor and database backups are required before the admin goes online.

## 7. Stages

| Stage | Work | State |
|---|---|---|
| 0 | Remove Notion and the previous course | done |
| 1 | Drafts, rules, releases and export in the API | done |
| 2 | `apps/admin`: word list, editor, releases | done |
| 3 | Course days, archive, rollback, usage in exercises, trainer preview | next |
| 4 | CSV import with preview, AI suggestions, upload of images and audio | planned |
| 5 | Login, hosting, split of the services | planned |
| Later | Editors for theory and exercises | idea |

**AI suggestions:** a button fills in forms, example and translation. The result stays a suggestion until a person confirms it. The key stays on the server.

**Images:** author and licence are stored with the file, not with the word. An image without rights is not published.

## 8. Limits

These follow from the decision to keep the fields of a word:

- **Homonyms.** A second *Bank* cannot be added; both meanings go into one translation.
- **Government.** There is no field for the case that a verb or preposition takes.
- **Topics.** Words cannot be grouped by situation.

Roles, invitations, customers and company glossaries are also not part of this design.

# Lexicon data model

> **Status:** the content tables are built; users, playlists and progress on the server are a design · **Updated:** 2026-12-25

The types are in [`lexeme.model.ts`](../packages/shared/src/models/lexeme.model.ts), the schema in the migrations [`0001`](../apps/api/src/database/migrations/0001_units_and_exercises.ts), [`0002`](../apps/api/src/database/migrations/0002_lexicon.ts) and [`0003`](../apps/api/src/database/migrations/0003_admin.ts). Comments in the code refer to the section numbers below.

## 1. One table for words and phrases

Words and phrases share the table `lexemes` and differ by `kind`. What only one part of speech has is in a child table with a 1:1 relation.

- Playlists, progress, days and translations are the same for a word and a phrase. Two tables would double each of these relations.
- The border is vague: *Grüß Gott* is a phrase, *zu Fuß gehen* is debatable. A column can be corrected without a migration.
- Child tables keep the checks in the database. A `jsonb` column would lose them, and the parts of speech of German do not change.

## 2. Tables

| Table | Holds |
|---|---|
| `lexemes` | `kind`, `level`, `headword`, `part_of_speech`, `is_austrian`, `standard_variant`, `image_url`, `audio_url`, `position` |
| `lexeme_nouns` | `article`, `plural`, `genitive` |
| `lexeme_verbs` | `auxiliary`, `is_separable`, `is_irregular`, six present forms, `praeteritum`, `partizip_2` |
| `lexeme_adjectives` | `comparative`, `superlative` |
| `lexeme_translations` | one row per lexeme and `locale` |
| `lexeme_examples`, `lexeme_example_translations` | sentences with their order, and their translations per `locale` |
| `unit_lexemes` | `unit_id`, `lexeme_id`, `position`: the only relation between days and words |
| `units`, `exercises` | see [exercises](./exercises-architecture.md) |
| `content_meta` | facts about the content set, among them whether it is loaded and whether it was edited |
| `lexeme_drafts`, `lexeme_versions`, `content_releases` | see [content admin](./admin-design.md) |

What is worth knowing:

- **`plural IS NULL` has a meaning:** the noun has no plural (*Milch*). The plural trainer skips it.
- **`level` belongs to the word** and not to the day that teaches it.
- **`standard_variant`** is what standard German says instead: *Erdapfel* has *Kartoffel*.
- **Six columns for the present tense** instead of a table of forms. The paradigm is small and fixed, and a word card needs all six at once.
- **`Unit.wordIds` and `Lexeme.dayIds` both come from `unit_lexemes`.** Renumbering a day changes one row.
- **Ids are `text`,** so content can bring its own. Lists of values are `CHECK` constraints, which are easier to change than an enum type.
- **`position` keeps the order of the files,** so the API answers in the same order as the static JSON.
- **Homonyms are not possible.** `(headword, part_of_speech)` is unique, so *die Bank* (bench) and *die Bank* (bank) share one entry with both meanings in the translation.

## 3. Playlists and own words (design)

Today both live in the browser as one document (`PlaylistsDocument`). An own word has a German word and a translation, and if known the article, the plural, one example with its translation and the Austrian mark. On the server:

- A word of the learner's own is a row in `lexemes` with `owner_user_id`; `NULL` means the common catalogue. A playlist item then always points to a lexeme, whoever wrote it.
- `playlists (id, user_id, title)` and `playlist_items (playlist_id, lexeme_id, position)`.
- Playlists are private. The user id comes from the session and never from the request.

## 4. Progress (design)

`lexeme_progress (user_id, lexeme_id, mode, step, due)` with the key `(user_id, lexeme_id, mode)`. `step` and `due` mean the same as in the browser ([repetition by date](./architecture.md#repetition-by-date)). `due` is a `date` without a time, because the day of the learner counts and not the day of the server.

Progress belongs to the learner, the word and the mode, not to the list in which the word appeared. A word learned on day 2 stays known in every playlist.

## 5. Level and language

- **Level.** A learner sees words of the own level and below. This is a product rule and not a security rule, so the site applies it. With accounts it becomes a condition in the query. The filter on `owner_user_id` is the opposite: it protects privacy and belongs in every query.
- **Language.** Translations are resolved on the server. The client sends `locale` as a hint and gets one string per word, never a map of languages. The hint works only until the first release: the word tables hold translations per language, and a word without one falls back to the language of the content. A release is a snapshot in one language and is served as it is, whatever the hint says. A second course language therefore needs releases per language first. A change of the interface language loads the lexicon again.

## 6. Response

`GET /api/lexicon` and `public/data/lexicon.json` have the same shape:

```json
{
  "locale": "en",
  "userLevel": "A2",
  "lexemes": [
    {
      "id": "lex-0001",
      "kind": "word",
      "level": "A1",
      "headword": "Tag",
      "partOfSpeech": "noun",
      "translation": "day",
      "isAustrian": false,
      "standardVariant": null,
      "imageUrl": null,
      "audioUrl": null,
      "dayIds": [1],
      "noun": { "article": "der", "plural": "die Tage", "genitive": "des Tages" },
      "examples": [
        { "id": "ex-0001-1", "text": "Guten Tag!", "translation": "Good day!", "audioUrl": null }
      ]
    }
  ]
}
```

## 7. Open questions

- **Homonyms:** a sense in the key would allow them. Not decided.
- **Level of a phrase:** every entry has one level. If the same phrase suits several levels, the level moves to `lexeme_units`.
- **Second language:** a release holds one language, see section 5.
- **Government:** the case a verb or a preposition takes (*helfen* + dative) has no field.
- **Topics:** words cannot be grouped by situation, such as shopping or a visit to the doctor.
- **Audio:** recorded or synthesised, and whether one word needs several voices.
- **Images:** many of them would need a table with size, author, licence and alternative text.

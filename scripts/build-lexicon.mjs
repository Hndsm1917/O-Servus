// Builds apps/web/public/data/lexicon.json from words.json (Notion export) + the
// hand-written lexemes already in lexicon.json. Run: pnpm build:lexicon
//
// Why: the trainer, day decks and unit pages resolve units.json / exercise `wordIds`
// through the lexicon (WordIndexService). words.json ids therefore have to exist there.
//
// Mapping rules (see mapWordToLexeme / buildLexicon):
//  - lexeme id = Word id, so every existing `wordIds` entry keeps resolving.
//  - level: always A1 -- the course is A1 and words.json carries no level signal
//    (its `unit` is "Lektion N", a lesson, not a CEFR level).
//  - kind: "phrase" for an "Ausdruck" with whitespace in the term, otherwise "word".
//  - partOfSpeech: German Notion label -> PartOfSpeech (PART_OF_SPEECH below);
//    government info ("Präp + Dativ", "Verb + Modal") is dropped, no Lexeme field for it.
//  - noun block only for nouns that have an article; plural is copied verbatim ("die Ämter").
//  - examples: the single Word example becomes one LexemeExample (id "ex-<wordId>").
//  - dayIds: derived from units.json (every unit whose wordIds contains the word).
//  - translation is copied as is (words.json is Russian; lexicon.json `locale` is kept).
//
// Hand-written lexemes (id "lex-NNNN", or carrying "ex-NNNN-N" example ids) are preserved.
// On a headword collision (case/punctuation-insensitive) the hand-written lexeme wins
// all its fields, but takes over the Word's id (so wordIds resolve; nothing else
// references the old "lex-" ids), gets the lower of the two levels and the union of
// dayIds. Because the "ex-NNNN-N" example ids stay on it, a re-run still recognises it
// as hand-written, which keeps the script idempotent.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../apps/web/public/data');
const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const COURSE_LEVEL = 'A1';

export const PART_OF_SPEECH = {
  Nomen: 'noun',
  Verb: 'verb',
  'Verb + Modal': 'verb',
  'Verb + Dativ': 'verb',
  Adjektiv: 'adjective',
  Adverb: 'adverb',
  'Präp + Dativ': 'preposition',
  'Präp + Akk': 'preposition',
  Artikelwort: 'pronoun',
  Fragewort: 'adverb',
  Ausdruck: 'expression',
  Partikel: 'particle',
  Pronomen: 'pronoun'
};
const INTERROGATIVE_PRONOUNS = new Set(['wer', 'was', 'wem', 'wen']);

export function mapPartOfSpeech(word) {
  if (word.partOfSpeech === 'Fragewort' && INTERROGATIVE_PRONOUNS.has(word.term.toLowerCase())) return 'pronoun';
  return PART_OF_SPEECH[word.partOfSpeech] ?? null;
}

/** Word -> Lexeme. `dayIds` is passed in (derived from units.json). */
export function mapWordToLexeme(word, dayIds = []) {
  const partOfSpeech = mapPartOfSpeech(word);
  const article = word.gender ?? word.article ?? null;
  const lexeme = {
    id: word.id,
    kind: word.partOfSpeech === 'Ausdruck' && /\s/.test(word.term.trim()) ? 'phrase' : 'word',
    level: COURSE_LEVEL,
    headword: word.term,
    partOfSpeech,
    translation: word.translation,
    isAustrian: Boolean(word.isAustrian),
    standardVariant: null,
    imageUrl: null,
    audioUrl: null,
    dayIds: [...dayIds]
  };
  if (partOfSpeech === 'noun' && article) {
    lexeme.noun = { article, plural: word.plural ?? null, genitive: null };
  }
  lexeme.examples = word.example
    ? [{ id: `ex-${word.id}`, text: word.example, translation: word.exampleTranslation ?? '', audioUrl: null }]
    : [];
  return lexeme;
}

/** wordId -> sorted day numbers, from units.json. */
export function dayIdsByWord(units) {
  const map = new Map();
  for (const unit of units) {
    for (const id of unit.wordIds ?? []) {
      const days = map.get(id) ?? new Set();
      days.add(unit.day);
      map.set(id, days);
    }
  }
  return new Map([...map].map(([id, days]) => [id, [...days].sort((a, b) => a - b)]));
}

export const headwordKey = (headword) =>
  headword.normalize('NFC').toLowerCase().replace(/[\s!?.…,;:]+$/u, '').replace(/\s+/g, ' ').trim();

export const isHandWritten = (lexeme) =>
  /^lex-\d+$/.test(lexeme.id) || (lexeme.examples ?? []).some((e) => /^ex-\d{4}-\d+$/.test(e.id));

const levelRank = (level) => LEVELS.indexOf(level);

/** Folds a Word-derived lexeme into the hand-written one (see header). */
export function mergeCollision(hand, generated) {
  const level = levelRank(generated.level) < levelRank(hand.level) ? generated.level : hand.level;
  const dayIds = [...new Set([...(hand.dayIds ?? []), ...generated.dayIds])].sort((a, b) => a - b);
  return { ...hand, id: generated.id, level, dayIds };
}

function compareLexemes(a, b) {
  const day = (l) => (l.dayIds.length ? Math.min(...l.dayIds) : Infinity);
  return (
    levelRank(a.level) - levelRank(b.level) ||
    (day(a) === day(b) ? 0 : day(a) < day(b) ? -1 : 1) ||
    a.headword.localeCompare(b.headword, 'de') ||
    a.id.localeCompare(b.id)
  );
}

/** Pure: returns the new lexicon response object. */
export function buildLexicon({ words, units = [], existing }) {
  const days = dayIdsByWord(units);
  const generated = words.map((w) => mapWordToLexeme(w, days.get(w.id) ?? []));
  const byKey = new Map(generated.map((l) => [headwordKey(l.headword), l]));

  const out = new Map(generated.map((l) => [l.id, l]));
  for (const lexeme of existing?.lexemes ?? []) {
    if (!isHandWritten(lexeme)) continue; // regenerated from words.json
    const twin = byKey.get(headwordKey(lexeme.headword));
    if (twin) {
      out.delete(twin.id);
      out.set(twin.id, mergeCollision(lexeme, twin));
    } else out.set(lexeme.id, { ...lexeme, dayIds: lexeme.dayIds ?? [] });
  }
  return {
    note: existing?.note ?? '',
    locale: existing?.locale ?? 'en',
    userLevel: existing?.userLevel ?? 'A2',
    lexemes: [...out.values()].sort(compareLexemes)
  };
}

async function main() {
  const readJson = async (name) => JSON.parse(await readFile(path.join(DATA_DIR, name), 'utf8'));
  const [words, units, existing] = await Promise.all([
    readJson('words.json'),
    readJson('units.json'),
    readJson('lexicon.json')
  ]);
  const lexicon = buildLexicon({ words, units, existing });
  await writeFile(path.join(DATA_DIR, 'lexicon.json'), JSON.stringify(lexicon, null, 2) + '\n');
  const unmapped = words.filter((w) => mapPartOfSpeech(w) === null).length;
  console.log(
    `lexicon.json: ${existing.lexemes.length} -> ${lexicon.lexemes.length} lexemes` +
      (unmapped ? ` (${unmapped} words with unmapped partOfSpeech)` : '')
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

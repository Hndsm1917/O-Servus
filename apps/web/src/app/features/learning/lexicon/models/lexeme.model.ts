/**
 * Shapes here mirror the API response documented in docs/lexicon-data-model.md
 * one-to-one. public/data/lexicon.json is a stand-in for that endpoint, so
 * moving to a real backend should be a change of source, not of types.
 */

export type LevelId = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

/** Ordered weakest to strongest — the access rule compares by index. */
export const LEVELS: readonly LevelId[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export type LexemeKind = 'word' | 'phrase';

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'numeral'
  | 'particle'
  | 'interjection'
  | 'expression';

export type GermanArticle = 'der' | 'die' | 'das';
export type GermanAuxiliary = 'haben' | 'sein';

export interface NounForms {
  article: GermanArticle;
  /** null means the noun genuinely has no plural (Wasser, Milch, Fleisch). */
  plural: string | null;
  genitive: string | null;
}

export interface VerbForms {
  auxiliary: GermanAuxiliary;
  separable: boolean;
  irregular: boolean;
  present: {
    ich: string;
    du: string;
    er: string;
    wir: string;
    ihr: string;
    sie: string;
  };
  praeteritum: string;
  partizip2: string;
}

export interface AdjectiveForms {
  comparative: string | null;
  superlative: string | null;
}

export interface LexemeExample {
  id: string;
  /** German sentence. */
  text: string;
  /** Already resolved to the user's locale by the backend. */
  translation: string;
  audioUrl: string | null;
}

export interface Lexeme {
  id: string;
  kind: LexemeKind;
  level: LevelId;
  /** The German form as it is listed: "Tag", "gehen", "Grüß Gott". */
  headword: string;
  partOfSpeech: PartOfSpeech | null;
  /** Already resolved to the user's locale by the backend — never a map. */
  translation: string;
  isAustrian: boolean;
  /** What standard German says instead, for Austrian variants. */
  standardVariant: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
  dayIds: number[];
  noun?: NounForms;
  verb?: VerbForms;
  adjective?: AdjectiveForms;
  examples: LexemeExample[];
}

/** Exactly what GET /api/lexicon returns. */
export interface LexiconResponse {
  locale: string;
  userLevel: LevelId;
  lexemes: Lexeme[];
}

export function levelRank(level: LevelId): number {
  return LEVELS.indexOf(level);
}

/**
 * The rule from the brief: your own level and everything below it, never the
 * levels you have not reached. It is product gating, not access control —
 * there is nothing private behind it, only material that is not open yet.
 */
export function isUnlocked(level: LevelId, userLevel: LevelId): boolean {
  return levelRank(level) <= levelRank(userLevel);
}

export function displayHeadword(lexeme: Lexeme): string {
  return lexeme.noun ? `${lexeme.noun.article} ${lexeme.headword}` : lexeme.headword;
}

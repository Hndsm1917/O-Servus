/**
 * Shapes of /api/admin, see docs/admin-design.md. Nothing here reaches the
 * learner: the site reads `Lexeme` and `Unit` from a published release.
 */
import type {
  AdjectiveForms,
  GermanArticle,
  GermanAuxiliary,
  LevelId,
  Lexeme,
  LexemeExample,
  LexemeKind,
  PartOfSpeech,
  VerbForms
} from './lexeme.model';
import type { Unit } from './unit.model';

/**
 * A word while it is being written: the fields of `Lexeme`, any of which may
 * still be missing. Texts are empty strings until filled in, choices are null.
 */
export interface LexemeDraft {
  kind: LexemeKind;
  level: LevelId | null;
  headword: string;
  partOfSpeech: PartOfSpeech | null;
  translation: string;
  isAustrian: boolean;
  standardVariant: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
  noun?: NounDraft;
  verb?: VerbDraft;
  adjective?: AdjectiveForms;
  examples: LexemeExample[];
}

export interface NounDraft {
  article: GermanArticle | null;
  plural: string | null;
  genitive: string | null;
  /** The editor said there is none. Without it an empty plural is only a gap. */
  noPlural: boolean;
}

export type VerbDraft = Omit<VerbForms, 'auxiliary'> & { auxiliary: GermanAuxiliary | null };

/** `error` keeps a word from being marked ready, `warning` only shows a gap. */
export type IssueSeverity = 'error' | 'warning';

export type LexemeIssueCode =
  | 'headword-missing'
  | 'part-of-speech-missing'
  | 'level-missing'
  | 'translation-missing'
  | 'article-missing'
  | 'plural-unconfirmed'
  | 'verb-forms-incomplete'
  | 'example-incomplete'
  | 'duplicate'
  | 'example-missing'
  | 'verb-forms-missing'
  | 'genitive-missing'
  | 'degrees-missing'
  | 'standard-variant-missing'
  | 'day-missing';

export interface LexemeIssue {
  code: LexemeIssueCode;
  severity: IssueSeverity;
  /** The word that is already there, for `duplicate`. */
  lexemeId?: string;
}

/** One word as the editor sees it: the draft if there is one, else what is ready. */
export interface AdminLexeme {
  id: string;
  content: LexemeDraft;
  /**
   * Counts every change of the word in the admin and never starts over, so a
   * change can say what it was made from. 0 while nobody has changed the word.
   */
  version: number;
  /** `content` is a draft, not the ready word. */
  hasDraft: boolean;
  /** Marked ready at least once, so it goes into the next release. */
  ready: boolean;
  /** Days of the course that teach it. */
  dayIds: number[];
  issues: LexemeIssue[];
}

export interface ContentRelease {
  id: number;
  note: string;
  createdAt: string;
  /** The one the site shows. */
  current: boolean;
  lexemes: number;
  units: number;
}

export interface Change<T> {
  before: T;
  after: T;
  /** Top-level fields that differ. */
  fields: string[];
}

export interface ChangeSet<T> {
  added: T[];
  changed: Change<T>[];
  removed: T[];
}

/** What the next release would change on the site. */
export interface ReleasePreview {
  /** The days of a word are left out: they follow from the units. */
  lexemes: ChangeSet<Lexeme>;
  units: ChangeSet<Unit>;
  /** Words that must be fixed first; not empty means the release is refused. */
  blocked: { id: string; headword: string; issues: LexemeIssue[] }[];
  /** Drafts that would stay behind. */
  drafts: number;
}

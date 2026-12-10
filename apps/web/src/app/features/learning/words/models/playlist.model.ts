import type { Word, WordGender } from './word.model';

/** Prefix keeps user-authored ids from ever colliding with Notion uuids, so a
 * re-run of `pnpm sync:words` can't overwrite or orphan them. */
export const OWN_WORD_PREFIX = 'own-';

/** A word the user typed in themselves rather than pulling from Notion. */
export interface OwnWord {
  id: string;
  term: string;
  translation: string;
  /** der/die/das — optional, but without it the word can't be drilled for gender. */
  article: WordGender;
  /** Plural form, ideally with its article ("die Tage"), or null if unknown. */
  plural: string | null;
  createdAt: string;
}

export interface Playlist {
  id: string;
  title: string;
  /** Ids of both Notion words (picked from the dictionary) and own words. */
  wordIds: string[];
  createdAt: string;
}

/**
 * Everything the user authored, as one JSON document. It lives in
 * localStorage for now, but the shape is deliberately what an API would
 * return — moving to a backend should mean swapping the read/write pair in
 * PlaylistsService, not reshaping the data.
 */
export interface PlaylistsDocument {
  version: 1;
  ownWords: OwnWord[];
  playlists: Playlist[];
}

export function emptyDocument(): PlaylistsDocument {
  return { version: 1, ownWords: [], playlists: [] };
}

/**
 * Own words join the same index as the Notion ones so every consumer — the
 * table, the trainer, the deck resolver — works with a single Word type.
 */
export function ownWordToWord(own: OwnWord): Word {
  return {
    id: own.id,
    term: own.term,
    plural: own.plural,
    gender: own.article,
    article: own.article,
    partOfSpeech: own.article ? 'Nomen' : null,
    translation: own.translation,
    example: null,
    exampleTranslation: null,
    unit: null,
    isAustrian: false
  };
}

export function isOwnWord(wordId: string): boolean {
  return wordId.startsWith(OWN_WORD_PREFIX);
}

/**
 * A row added with "+" starts empty and is filled in place, so the editor has
 * to keep half-typed words. Only the finished ones reach the word index — an
 * unnamed or untranslated row has nothing to drill.
 */
export function isComplete(word: OwnWord): boolean {
  return word.term.trim().length > 0 && word.translation.trim().length > 0;
}

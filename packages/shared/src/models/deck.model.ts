import type { Word } from './word.model';

/** The four axes a set of words can come from. */
export type DeckKind = 'playlist' | 'day' | 'level' | 'filter';

export type TrainerMode = 'translation' | 'gender' | 'plural';

export interface DeckRef {
  kind: DeckKind;
  id: string;
}

/** A deck as shown on the picker — counts are already narrowed to one mode. */
export interface DeckSummary {
  ref: DeckRef;
  title: string;
  subtitle: string | null;
  /** Words in the deck that the current mode can actually drill. */
  total: number;
  known: number;
  percent: number;
  editable: boolean;
}

export interface DeckGroup {
  id: 'playlists' | 'days' | 'levels' | 'filters';
  title: string;
  decks: DeckSummary[];
}

/** A deck resolved to real words, ready to hand to the trainer. */
export interface Deck {
  ref: DeckRef;
  title: string;
  /** Course text (the topic of a day), so in the language of the course. */
  topic?: string;
  words: Word[];
  editable: boolean;
}

/**
 * Gender drills need an article and plural drills need a plural form, so each
 * mode sees a different slice of the same deck. Singularetantum (Wasser,
 * Fleisch, Milch…) legitimately have no plural and drop out of plural mode.
 */
export function isEligible(word: Word, mode: TrainerMode): boolean {
  switch (mode) {
    case 'translation':
      return true;
    case 'gender':
      return word.gender !== null;
    case 'plural':
      return word.gender !== null && !!word.plural;
  }
}

export function sameDeck(a: DeckRef | null, b: DeckRef | null): boolean {
  if (!a || !b) return a === b;
  return a.kind === b.kind && a.id === b.id;
}

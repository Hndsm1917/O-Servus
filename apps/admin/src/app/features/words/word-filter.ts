import { type AdminLexeme, type LevelId, LEVELS, type LexemeIssueCode, type PartOfSpeech } from '@o-servus/shared';

import { TEXTS } from '../../core/texts';

/** Selections that answer "what is left to do". Most stand for one issue of the API. */
export const GAPS = {
  errors: null,
  drafts: null,
  'not-ready': null,
  translation: 'translation-missing',
  example: 'example-missing',
  verbs: 'verb-forms-missing',
  genitive: 'genitive-missing',
  degrees: 'degrees-missing',
  standard: 'standard-variant-missing',
  day: 'day-missing'
} as const satisfies Record<string, LexemeIssueCode | null>;
export type Gap = keyof typeof GAPS;

/** The filter as it stands in the address, so a reload and "back" keep it. */
export interface WordFilter {
  q?: string;
  level?: LevelId;
  pos?: PartOfSpeech;
  day?: string;
  austrian?: 'yes';
  gap?: Gap;
}

const strip = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '');

/** Written as it is typed without a German keyboard: "strasse", "uber" and "ueber" all find their word. */
export function searchable(text: string): string {
  const lower = text.toLowerCase().replaceAll('ß', 'ss');
  const long = lower.normalize('NFC').replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue');
  return long === lower ? strip(lower) : `${strip(lower)}\n${strip(long)}`;
}

function matchesGap({ issues, draftVersion, ready }: AdminLexeme, gap: Gap): boolean {
  switch (gap) {
    case 'errors':
      return issues.some(({ severity }) => severity === 'error');
    case 'drafts':
      return draftVersion !== null;
    case 'not-ready':
      return !ready;
    default:
      return issues.some(({ code }) => code === GAPS[gap]);
  }
}

export function matches(word: AdminLexeme, filter: WordFilter): boolean {
  const { content } = word;
  if (filter.level && content.level !== filter.level) return false;
  if (filter.pos && content.partOfSpeech !== filter.pos) return false;
  if (filter.day && !word.dayIds.includes(Number(filter.day))) return false;
  if (filter.austrian && !content.isAustrian) return false;
  if (filter.gap && !matchesGap(word, filter.gap)) return false;

  const query = strip((filter.q ?? '').trim().toLowerCase().replaceAll('ß', 'ss'));
  if (!query) return true;
  return [content.headword, content.translation, ...content.examples.map(({ text }) => text)].some((text) =>
    searchable(text).includes(query)
  );
}

/**
 * The word to go on with. A word that has just been completed no longer matches
 * its own selection, so its place in the whole list decides, not its place in
 * the selection. After the last word it starts over.
 */
export function nextMatch(words: AdminLexeme[], id: string, filter: WordFilter): AdminLexeme | null {
  const start = words.findIndex((word) => word.id === id) + 1;
  return [...words.slice(start), ...words.slice(0, start)].find((word) => word.id !== id && matches(word, filter)) ?? null;
}

export const oneOf = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
  allowed.find((item) => item === value);

/** Reads the filter from an address; anything unknown in it is left out. */
export function parseFilter(params: Record<string, unknown>): WordFilter {
  const { q, day } = params;
  return {
    q: typeof q === 'string' && q ? q : undefined,
    level: oneOf(params['level'], LEVELS),
    pos: oneOf(params['pos'], Object.keys(TEXTS.partsOfSpeech) as PartOfSpeech[]),
    day: typeof day === 'string' && /^\d+$/.test(day) ? day : undefined,
    austrian: oneOf(params['austrian'], ['yes']),
    gap: oneOf(params['gap'], Object.keys(GAPS) as Gap[])
  };
}

export function isFiltered(filter: WordFilter): boolean {
  return Object.values(filter).some(Boolean);
}

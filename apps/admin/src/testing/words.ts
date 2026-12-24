import type { AdminLexeme, LexemeDraft } from '@o-servus/shared';

import { EMPTY_DRAFT } from '../app/features/words/word-editor/draft';

/** A ready, complete word; a test changes only what it is about. */
export function adminWord(
  id: string,
  content: Partial<LexemeDraft> = {},
  word: Partial<Omit<AdminLexeme, 'id' | 'content'>> = {}
): AdminLexeme {
  return {
    id,
    content: { ...EMPTY_DRAFT, level: 'A1', headword: id, partOfSpeech: 'adverb', translation: `${id} (en)`, ...content },
    version: 0,
    hasDraft: false,
    ready: true,
    dayIds: [1],
    issues: [],
    ...word
  };
}

export const SEMMEL = adminWord('semmel', {
  headword: 'Semmel',
  partOfSpeech: 'noun',
  translation: 'bread roll',
  isAustrian: true,
  standardVariant: 'Brötchen',
  noun: { article: 'die', plural: 'die Semmeln', genitive: 'der Semmel', noPlural: false },
  examples: [{ id: 'e1', text: 'Eine Semmel, bitte.', translation: 'A roll, please.', audioUrl: null }]
});

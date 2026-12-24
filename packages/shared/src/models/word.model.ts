export type WordGender = 'der' | 'die' | 'das' | null;
export type WordArticle = 'der' | 'die' | 'das' | null;

/**
 * One flat word for the trainer, the decks and the word lists: made from a
 * lexeme of the lexicon or from a word of the learner's own.
 */
export interface Word {
  id: string;
  term: string;
  plural: string | null;
  gender: WordGender;
  article: WordGender;
  partOfSpeech: string | null;
  translation: string;
  example: string | null;
  exampleTranslation: string | null;
  unit: string | null;
  isAustrian: boolean;
}

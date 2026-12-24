import type { PictureName } from './picture/picture';

export interface WordPair {
  /** Also the key of the meaning in `landing.words.meanings`. */
  picture: Exclude<PictureName, 'snack' | 'tram'>;
  austrian: string;
  german: string;
}

/** Austrian word, its counterpart in Germany and a drawing instead of a translation. */
export const WORD_PAIRS: WordPair[] = [
  { picture: 'tomato', austrian: 'Paradeiser', german: 'Tomate' },
  { picture: 'roll', austrian: 'Semmel', german: 'Brötchen' },
  { picture: 'apricot', austrian: 'Marille', german: 'Aprikose' },
  { picture: 'potato', austrian: 'Erdapfel', german: 'Kartoffel' },
  { picture: 'calendar', austrian: 'Jänner', german: 'Januar' },
  { picture: 'bag', austrian: 'Sackerl', german: 'Tüte' }
];

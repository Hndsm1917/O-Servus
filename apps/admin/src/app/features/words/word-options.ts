import { type LexemeDraft, LEVELS, type PartOfSpeech } from '@o-servus/shared';

import type { SelectOption } from '../../core/select-field/select-field';
import { TEXTS } from '../../core/texts';

export const LEVEL_OPTIONS: readonly SelectOption[] = LEVELS.map((level) => ({ value: level, label: level }));

export const PART_OPTIONS: readonly SelectOption[] = (Object.keys(TEXTS.partsOfSpeech) as PartOfSpeech[]).map(
  (value) => ({ value, label: TEXTS.partsOfSpeech[value] })
);

/** "die Semmel"; empty while there is no word. */
export function displayTitle({ headword, partOfSpeech, noun }: LexemeDraft): string {
  const word = headword.trim();
  return word && partOfSpeech === 'noun' && noun?.article ? `${noun.article} ${word}` : word;
}

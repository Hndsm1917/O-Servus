import { type LexemeDraft, LEVELS, type PartOfSpeech, type VerbDraft } from '@o-servus/shared';

import type { SelectOption } from '../../core/select-field/select-field';
import { TEXTS } from '../../core/texts';

export const LEVEL_OPTIONS: readonly SelectOption[] = LEVELS.map((level) => ({ value: level, label: level }));

export const PART_OPTIONS: readonly SelectOption[] = (Object.keys(TEXTS.partsOfSpeech) as PartOfSpeech[]).map(
  (value) => ({ value, label: TEXTS.partsOfSpeech[value] })
);

/** In the order of a grammar table. The database returns the forms of a verb in an order of its own. */
export const PERSONS = Object.keys(TEXTS.editor.pronouns) as (keyof VerbDraft['present'])[];

/** "die Semmel"; empty while there is no word. */
export function displayTitle({ headword, partOfSpeech, noun }: LexemeDraft): string {
  const word = headword.trim();
  return word && partOfSpeech === 'noun' && noun?.article ? `${noun.article} ${word}` : word;
}

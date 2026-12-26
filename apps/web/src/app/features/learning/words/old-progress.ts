import { inject, Injector } from '@angular/core';
import { TRAINER_MODES } from '@o-servus/shared';

import { readStored, removeStorage, storageCodecs } from '../../../core/storage';
import { addDays, learningDay, type Repetition, STEPS } from './repetition';
import { WordsProgressService } from './words-progress.service';

/**
 * Up to v0.3.0 the browser kept two lists per mode, known and missed words,
 * without a date. Nobody should start over: known words come back during the
 * next week, a few every day, and mistakes today.
 */
export function takeOverOldProgress(): void {
  const injector = inject(Injector);

  for (const mode of TRAINER_MODES) {
    const knownKey = `o-servus-words-known-${mode}`;
    const missedKey = `o-servus-words-missed-${mode}`;
    const known = readStored(knownKey, storageCodecs.stringSet);
    const missed = readStored(missedKey, storageCodecs.stringSet);
    if (!known && !missed) continue;

    const today = learningDay();
    const words = new Map<string, Repetition>();
    missed?.forEach((id) => words.set(id, { step: 0, due: today }));
    [...(known ?? [])].forEach((id, index) => {
      const days = 1 + (index % 7);
      // The step that waits at least that long, as if the word had come this far.
      words.set(id, { step: STEPS.findIndex((wait) => wait >= days) + 1, due: addDays(today, days) });
    });

    // Without room for the new entry the old ones stay for the next visit.
    if (injector.get(WordsProgressService).adopt(mode, words)) {
      removeStorage(knownKey);
      removeStorage(missedKey);
    }
  }
}

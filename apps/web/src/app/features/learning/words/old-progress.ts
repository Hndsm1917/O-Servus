import { TRAINER_MODES } from '@o-servus/shared';

import { readStored, removeStorage, storageCodecs, writeStorage } from '../../../core/storage';
import { addDays, learningDay, type Repetition, repetitionsCodec, STEPS } from './repetition';
import { REPETITION_PREFIX } from './words-progress.service';

/**
 * Up to v0.3.0 the browser kept two lists per mode, known and missed words,
 * without a date. Nobody should start over: known words come back during the
 * next week, a few every day, and mistakes today.
 */
export function takeOverOldProgress(): void {
  for (const mode of TRAINER_MODES) {
    const knownKey = `o-servus-words-known-${mode}`;
    const missedKey = `o-servus-words-missed-${mode}`;
    const known = readStored(knownKey, storageCodecs.stringSet);
    const missed = readStored(missedKey, storageCodecs.stringSet);
    if (!known && !missed) continue;

    const today = learningDay();
    const words = new Map<string, Repetition>(readStored(REPETITION_PREFIX + mode, repetitionsCodec));
    // What was answered since then is newer, for example with the old version in another tab.
    const add = (id: string, word: Repetition): void => void (words.has(id) || words.set(id, word));
    [...(known ?? [])].forEach((id, index) => {
      const days = 1 + (index % 7);
      // The step that waits at least that long, as if the word had come this far.
      add(id, { step: STEPS.findIndex((wait) => wait >= days) + 1, due: addDays(today, days) });
    });
    missed?.forEach((id) => add(id, { step: 0, due: today }));

    // Without room for the new entry the old ones stay for the next visit.
    if (writeStorage(REPETITION_PREFIX + mode, repetitionsCodec.serialize(words))) {
      removeStorage(knownKey);
      removeStorage(missedKey);
    }
  }
}

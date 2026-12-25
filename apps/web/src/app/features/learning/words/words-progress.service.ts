import { computed, DestroyRef, inject, Injectable, signal, type Signal } from '@angular/core';
import { TRAINER_MODES, type TrainerMode, type Word } from '@o-servus/shared';

import { type PersistedSignal, persistedSignal } from '../../../core/storage';
import {
  answered,
  daysBetween,
  learningDay,
  type Repetition,
  type Repetitions,
  repetitionsCodec,
  rests
} from './repetition';

export type { TrainerMode };

const REPETITION_PREFIX = 'o-servus-words-repetition-';

type WordIds = Signal<ReadonlySet<string>>;

interface ModeProgress {
  known: WordIds;
  missed: WordIds;
  due: WordIds;
  resting: WordIds;
}

/**
 * Tracks per trainer mode how well the user knows a word and when it is asked
 * again, so the trainer can leave out what is known and bring it back in time.
 *
 * Knowing a word belongs to the word, not to the deck it was met in: learning
 * "möchten" on day 2 shouldn't leave it waiting in every playlist that also
 * contains it. Decks show their own progress by intersecting with these sets.
 *
 * There's no backend/auth yet, so this persists to localStorage — good enough
 * for a single-device MVP.
 */
@Injectable({ providedIn: 'root' })
export class WordsProgressService {
  private readonly stores = this.createStore(REPETITION_PREFIX);

  /** A page can stay open overnight, so the clock is looked at again and again. */
  private readonly day = signal(learningDay());
  readonly today = this.day.asReadonly();

  private readonly progress = Object.fromEntries(
    TRAINER_MODES.map((mode) => [
      mode,
      {
        known: this.idsOf(mode, ({ step }) => step > 0),
        missed: this.idsOf(mode, ({ step }) => step === 0),
        due: this.idsOf(mode, (word, today) => !rests(word, today)),
        resting: this.idsOf(mode, rests)
      }
    ])
  ) as Record<TrainerMode, ModeProgress>;

  constructor() {
    const lookAtTheClock = (): void => this.day.set(learningDay());
    document.addEventListener('visibilitychange', lookAtTheClock);
    // A laptop that wakes up with this page in front of it reports nothing.
    const timer = setInterval(lookAtTheClock, 60_000);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', lookAtTheClock);
      clearInterval(timer);
    });
  }

  /** Answered right the last time. */
  known(mode: TrainerMode): WordIds {
    return this.progress[mode].known;
  }

  /** Answered wrong the last time: the hard words. */
  missed(mode: TrainerMode): WordIds {
    return this.progress[mode].missed;
  }

  /** Answered before and to be asked again now: the day has come, or the answer was wrong. */
  due(mode: TrainerMode): WordIds {
    return this.progress[mode].due;
  }

  /** Known, and not to be asked today. */
  resting(mode: TrainerMode): WordIds {
    return this.progress[mode].resting;
  }

  /** Days until the first of these words is asked again. Null when none of them rests. */
  daysToNext(mode: TrainerMode, words: readonly Word[]): number | null {
    const resting = this.resting(mode)();
    const dates = words
      .filter(({ id }) => resting.has(id))
      .map(({ id }) => daysBetween(this.today(), this.stores[mode]().get(id)!.due));
    return dates.length > 0 ? dates.reduce((a, b) => Math.min(a, b)) : null;
  }

  markKnown(mode: TrainerMode, wordId: string): void {
    this.record(mode, wordId, true);
  }

  /** A word answered wrong stays on the hard list until it's answered right. */
  markMissed(mode: TrainerMode, wordId: string): void {
    this.record(mode, wordId, false);
  }

  /** Adds words that were learned elsewhere. Returns false while they are only in memory. */
  adopt(mode: TrainerMode, words: Repetitions): boolean {
    // What was answered here is newer.
    this.stores[mode].update((all) => new Map([...words, ...all]));
    return this.stores[mode].saved();
  }

  /** These words become new again. */
  reset(mode: TrainerMode, wordIds: readonly string[]): void {
    const gone = new Set(wordIds);
    this.stores[mode].update((all) => new Map([...all].filter(([id]) => !gone.has(id))));
  }

  private record(mode: TrainerMode, wordId: string, right: boolean): void {
    const today = learningDay();
    this.day.set(today);
    this.stores[mode].update((all) => {
      const before = all.get(wordId);
      const after = answered(before, right, today);
      return after === before ? all : new Map(all).set(wordId, after);
    });
  }

  private idsOf(mode: TrainerMode, matches: (word: Repetition, today: string) => boolean): WordIds {
    return computed(() => {
      const today = this.day();
      return new Set([...this.stores[mode]()].filter(([, word]) => matches(word, today)).map(([id]) => id));
    });
  }

  private createStore(prefix: string): Record<TrainerMode, PersistedSignal<Repetitions>> {
    return Object.fromEntries(
      TRAINER_MODES.map((mode) => [
        mode,
        persistedSignal<Repetitions>(prefix + mode, { fallback: new Map(), ...repetitionsCodec, shared: true })
      ])
    ) as Record<TrainerMode, PersistedSignal<Repetitions>>;
  }
}

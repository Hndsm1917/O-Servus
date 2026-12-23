import { Injectable } from '@angular/core';

import { persistedSignal, storageCodecs } from '../../../core/storage';

const STORAGE_KEY = 'o-servus-exercise-progress';

/**
 * Tracks which exercises are completed. Same single-device localStorage
 * approach as WordsProgressService; the shape (Record keyed by exercise id)
 * is meant to survive a later move to a backend API unchanged.
 */
@Injectable({ providedIn: 'root' })
export class UnitsProgressService {
  readonly completed = persistedSignal<ReadonlySet<string>>(STORAGE_KEY, {
    fallback: new Set<string>(),
    ...storageCodecs.stringSet
  });

  isCompleted(exerciseId: string): boolean {
    return this.completed().has(exerciseId);
  }

  markCompleted(exerciseId: string): void {
    const current = this.completed();
    if (current.has(exerciseId)) return;

    const next = new Set(current);
    next.add(exerciseId);
    this.completed.set(next);
  }

  reset(exerciseIds: string[]): void {
    const next = new Set(this.completed());
    for (const id of exerciseIds) next.delete(id);
    this.completed.set(next);
  }
}

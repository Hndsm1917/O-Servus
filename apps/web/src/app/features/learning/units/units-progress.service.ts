import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'o-servus-exercise-progress';

/**
 * Tracks which exercises are completed. Same single-device localStorage
 * approach as WordsProgressService; the shape (Record keyed by exercise id)
 * is meant to survive a later move to a backend API unchanged.
 */
@Injectable({ providedIn: 'root' })
export class UnitsProgressService {
  readonly completed = signal<ReadonlySet<string>>(this.readStored());

  isCompleted(exerciseId: string): boolean {
    return this.completed().has(exerciseId);
  }

  markCompleted(exerciseId: string): void {
    const current = this.completed();
    if (current.has(exerciseId)) return;

    const next = new Set(current);
    next.add(exerciseId);
    this.completed.set(next);
    this.persist(next);
  }

  reset(exerciseIds: string[]): void {
    const next = new Set(this.completed());
    for (const id of exerciseIds) next.delete(id);
    this.completed.set(next);
    this.persist(next);
  }

  private readStored(): ReadonlySet<string> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  private persist(ids: ReadonlySet<string>): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)));
  }
}

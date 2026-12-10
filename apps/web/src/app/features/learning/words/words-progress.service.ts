import { Injectable, signal, type WritableSignal } from '@angular/core';

import type { TrainerMode } from './models/deck.model';

export type { TrainerMode };

const KNOWN_PREFIX = 'o-servus-words-known-';
const MISSED_PREFIX = 'o-servus-words-missed-';
const MODES: TrainerMode[] = ['translation', 'gender', 'plural'];

/**
 * Tracks which words the user already knows, per trainer mode, so the trainer
 * can stop re-quizzing them, plus the ones they've got wrong at least once —
 * that's what the "hard words" deck is built from.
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
  private readonly knownByMode = this.createStore(KNOWN_PREFIX);
  private readonly missedByMode = this.createStore(MISSED_PREFIX);

  known(mode: TrainerMode): WritableSignal<ReadonlySet<string>> {
    return this.knownByMode[mode];
  }

  missed(mode: TrainerMode): WritableSignal<ReadonlySet<string>> {
    return this.missedByMode[mode];
  }

  markKnown(mode: TrainerMode, wordId: string): void {
    this.add(this.knownByMode, KNOWN_PREFIX, mode, wordId);
  }

  /** A word answered wrong stays on the hard list until it's answered right. */
  markMissed(mode: TrainerMode, wordId: string): void {
    this.add(this.missedByMode, MISSED_PREFIX, mode, wordId);
  }

  reset(mode: TrainerMode): void {
    this.knownByMode[mode].set(new Set());
    this.persist(KNOWN_PREFIX, mode, new Set());
  }

  private add(
    store: Record<TrainerMode, WritableSignal<ReadonlySet<string>>>,
    prefix: string,
    mode: TrainerMode,
    wordId: string
  ): void {
    const current = store[mode]();
    if (current.has(wordId)) return;

    const next = new Set(current);
    next.add(wordId);
    store[mode].set(next);
    this.persist(prefix, mode, next);
  }

  private createStore(prefix: string): Record<TrainerMode, WritableSignal<ReadonlySet<string>>> {
    return Object.fromEntries(
      MODES.map((mode) => [mode, signal(this.readStored(prefix, mode))])
    ) as Record<TrainerMode, WritableSignal<ReadonlySet<string>>>;
  }

  private readStored(prefix: string, mode: TrainerMode): ReadonlySet<string> {
    try {
      const raw = localStorage.getItem(prefix + mode);
      return raw ? new Set<string>(JSON.parse(raw)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }

  private persist(prefix: string, mode: TrainerMode, ids: ReadonlySet<string>): void {
    try {
      localStorage.setItem(prefix + mode, JSON.stringify(Array.from(ids)));
    } catch {
      // Storage unavailable — keep the in-memory progress for this session.
    }
  }
}

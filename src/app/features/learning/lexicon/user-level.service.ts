import { Injectable, signal } from '@angular/core';

import { LEVELS, type LevelId } from './models/lexeme.model';

const STORAGE_KEY = 'o-servus-user-level';

/**
 * Which CEFR level the learner is on. It decides what the lexicon shows: your
 * own level and everything below it, never the levels ahead.
 *
 * On the backend this is `users.current_level` and is set by placement, not by
 * the learner. Until auth exists it lives here so the gating can be built and
 * tested; the switcher in the UI is a development affordance.
 */
@Injectable({ providedIn: 'root' })
export class UserLevelService {
  readonly level = signal<LevelId>(this.read());

  setLevel(level: LevelId): void {
    this.level.set(level);

    try {
      localStorage.setItem(STORAGE_KEY, level);
    } catch {
      // Private mode — keep the level for this session only.
    }
  }

  private read(): LevelId {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return LEVELS.includes(stored as LevelId) ? (stored as LevelId) : 'A2';
    } catch {
      return 'A2';
    }
  }
}

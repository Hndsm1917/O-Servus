import { Injectable } from '@angular/core';
import { type LevelId, LEVELS } from '@o-servus/shared';

import { persistedSignal, storageCodecs } from '../../../core/storage';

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
  readonly level = persistedSignal<LevelId>(STORAGE_KEY, {
    fallback: 'A2',
    ...storageCodecs.oneOf<LevelId>(LEVELS)
  });

  setLevel(level: LevelId): void {
    this.level.set(level);
  }
}

import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';

import { LocaleService } from '../../../core/i18n/locale.service';
import { isUnlocked, type Lexeme, type LexiconResponse } from './models/lexeme.model';
import { UserLevelService } from './user-level.service';

/**
 * Loads the lexicon.
 *
 * Reads the static snapshot in public/data/lexicon.json, which stands in for
 * `GET /api/lexicon` until the backend exists — the shape is identical, so the
 * swap is a change of URL.
 *
 * The request is keyed on the interface locale on purpose: translations are
 * resolved server-side (see docs/lexicon-data-model.md §5), so switching the
 * language has to refetch rather than re-read something cached on the client.
 */
@Injectable({ providedIn: 'root' })
export class LexiconService {
  private readonly http = inject(HttpClient);
  private readonly locale = inject(LocaleService);
  private readonly userLevel = inject(UserLevelService);

  private readonly response = toSignal(
    toObservable(this.locale.locale).pipe(
      switchMap((locale) =>
        this.http.get<LexiconResponse>('data/lexicon.json', { params: { locale } })
      )
    ),
    { initialValue: null }
  );

  readonly loaded = computed(() => this.response() !== null);

  /** Everything the catalog holds, including levels the learner has not reached. */
  readonly all = computed<Lexeme[]>(() => this.response()?.lexemes ?? []);

  /** What this learner is allowed to see — their level and every level below. */
  readonly unlocked = computed(() =>
    this.all().filter((lexeme) => isUnlocked(lexeme.level, this.userLevel.level()))
  );

  readonly words = computed(() => this.unlocked().filter((lexeme) => lexeme.kind === 'word'));
  readonly phrases = computed(() => this.unlocked().filter((lexeme) => lexeme.kind === 'phrase'));

  readonly byId = computed(() => new Map(this.all().map((lexeme) => [lexeme.id, lexeme])));

  /** Counts per level, including locked ones — the picker shows what is ahead. */
  readonly countsByLevel = computed(() => {
    const counts = new Map<string, number>();
    for (const lexeme of this.all()) {
      counts.set(lexeme.level, (counts.get(lexeme.level) ?? 0) + 1);
    }
    return counts;
  });

  find(id: string): Lexeme | undefined {
    return this.byId().get(id);
  }
}

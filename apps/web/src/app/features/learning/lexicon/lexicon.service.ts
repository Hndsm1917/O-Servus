import { computed, inject, Injectable } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, of, scan, startWith, Subject, switchMap } from 'rxjs';
import { isUnlocked, type Lexeme, type LexiconResponse } from '@o-servus/shared';

import { ContentSource } from '../../../core/api/content-source';
import { LocaleService } from '../../../core/i18n/locale.service';
import { UserLevelService } from './user-level.service';

/**
 * Loads the lexicon.
 *
 * Reads `GET /api/lexicon` when an API is configured, otherwise the static
 * snapshot in public/data/lexicon.json (ContentSource decides; shapes match).
 *
 * The request is keyed on the interface locale on purpose: translations are
 * resolved server-side (see docs/lexicon-data-model.md §5), so switching the
 * language has to refetch rather than re-read something cached on the client.
 */
@Injectable({ providedIn: 'root' })
export class LexiconService {
  private readonly content = inject(ContentSource);
  private readonly locale = inject(LocaleService);
  private readonly userLevel = inject(UserLevelService);

  private readonly retries = new Subject<void>();

  private readonly response = toSignal(
    combineLatest([toObservable(this.locale.locale), this.retries.pipe(startWith(undefined))]).pipe(
      switchMap(([locale]) =>
        this.content
          .get<LexiconResponse>({
            apiPath: 'lexicon',
            staticPath: 'data/lexicon.json',
            params: { locale }
          })
          .pipe(catchError(() => of('failed' as const)))
      ),
      // Words that are here already are better than none, also in the other language.
      scan(
        (last: LexiconResponse | 'failed' | null, answer) => (answer === 'failed' && last !== null ? last : answer),
        null
      )
    ),
    { initialValue: null }
  );

  /** The answer is here, also when it says that there is none. */
  readonly loaded = computed(() => this.response() !== null);

  /** The catalog could not be loaded. Own word lists work without it. */
  readonly failed = computed(() => this.response() === 'failed');

  /** Everything the catalog holds, including levels the learner has not reached. */
  readonly all = computed<Lexeme[]>(() => {
    const response = this.response();
    return response === null || response === 'failed' ? [] : response.lexemes;
  });

  /** The catalog has arrived and holds nothing: the course is being rebuilt. */
  readonly empty = computed(() => this.loaded() && !this.failed() && this.all().length === 0);

  /** What this learner is allowed to see — their level and every level below. */
  readonly unlocked = computed(() =>
    this.all().filter((lexeme) => isUnlocked(lexeme.level, this.userLevel.level()))
  );

  readonly words = computed(() => this.unlocked().filter((lexeme) => lexeme.kind === 'word'));
  readonly phrases = computed(() => this.unlocked().filter((lexeme) => lexeme.kind === 'phrase'));

  readonly byId = computed(() => new Map(this.all().map((lexeme) => [lexeme.id, lexeme])));

  /** Asks once more for a catalog that could not be loaded. */
  retry(): void {
    if (this.failed()) this.retries.next();
  }

  find(id: string): Lexeme | undefined {
    return this.byId().get(id);
  }
}

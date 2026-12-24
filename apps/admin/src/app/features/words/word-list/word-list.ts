import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { AdminLexeme } from '@o-servus/shared';

import { SelectField } from '../../../core/select-field/select-field';
import { TextField } from '../../../core/text-field/text-field';
import { TEXTS } from '../../../core/texts';
import { WordsStore } from '../../../core/words.store';
import { GAPS, type Gap, isFiltered, matches, parseFilter, type WordFilter } from '../word-filter';
import { displayTitle, LEVEL_OPTIONS, PART_OPTIONS } from '../word-options';

@Component({
  selector: 'app-word-list',
  imports: [RouterLink, SelectField, TextField],
  templateUrl: './word-list.html',
  styleUrl: './word-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(WordsStore);

  protected readonly texts = TEXTS;
  protected readonly levels = LEVEL_OPTIONS;
  protected readonly parts = PART_OPTIONS;
  protected readonly gaps = (Object.keys(GAPS) as Gap[]).map((value) => ({
    value,
    label: TEXTS.list.selections[value]
  }));
  protected readonly title = displayTitle;

  protected readonly words = this.store.words;
  protected readonly failure = this.store.failure;
  protected readonly filter = signal<WordFilter>({});
  protected readonly filtered = computed(() => isFiltered(this.filter()));
  protected readonly visible = computed(() => (this.words() ?? []).filter((word) => matches(word, this.filter())));
  protected readonly days = computed(() =>
    [...new Set((this.words() ?? []).flatMap(({ dayIds }) => dayIds))]
      .sort((a, b) => a - b)
      .map((day) => ({ value: String(day), label: String(day) }))
  );

  /** Own changes of the address still on their way; their echo must not undo newer typing. */
  private pending = 0;

  constructor() {
    this.route.queryParams.pipe(takeUntilDestroyed()).subscribe((params) => {
      if (this.pending === 0) this.filter.set(parseFilter(params));
    });
    void this.load();
  }

  protected load(): Promise<void> {
    return this.store.load();
  }

  protected select(part: Record<string, string | undefined>): void {
    // Through the parser: an empty option means "no filter".
    this.filter.set(parseFilter({ ...this.filter(), ...part }));
    this.pending++;
    void this.router
      .navigate([], { relativeTo: this.route, queryParams: this.filter(), replaceUrl: true })
      .finally(() => this.pending--);
  }

  protected reset(): void {
    this.select({ q: '', level: '', pos: '', day: '', austrian: '', gap: '' });
  }

  protected missing({ issues }: AdminLexeme): string {
    return issues.map(({ code }) => TEXTS.gaps[code]).join(', ');
  }

  protected state({ ready, draftVersion }: AdminLexeme): keyof typeof TEXTS.list.states {
    if (!ready) return 'fresh';
    return draftVersion === null ? 'ready' : 'edited';
  }
}

import { ChangeDetectionStrategy, Component, computed, inject, model, output } from '@angular/core';
import type { DeckRef, TrainerMode } from '@o-servus/shared';

import { CONTENT_LANG } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { CourseEmpty } from '../../layout/course-empty/course-empty';
import { LexiconService } from '../../lexicon/lexicon.service';
import { DecksService } from '../decks.service';

export interface DeckPick {
  ref: DeckRef;
  mode: TrainerMode;
}

/**
 * The screen the trainer opens on: pick a mode, then pick a deck. Mode comes
 * first because it decides what a deck is even worth — a day with no nouns has
 * nothing to drill for gender, and the counts on every card say so up front.
 */
@Component({
  selector: 'app-deck-picker',
  imports: [CourseEmpty],
  templateUrl: './deck-picker.html',
  styleUrl: './deck-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeckPicker {
  private readonly decks = inject(DecksService);

  protected readonly locale = inject(LocaleService);
  protected readonly contentLang = CONTENT_LANG;

  readonly picked = output<DeckPick>();
  readonly createPlaylist = output<void>();
  readonly editPlaylist = output<string>();

  /** Two-way so returning from a session lands back on the mode you drilled. */
  readonly mode = model<TrainerMode>('translation');

  protected readonly groups = computed(() => this.decks.groups(this.mode()));
  protected readonly catalogEmpty = inject(LexiconService).empty;

  protected readonly modes: TrainerMode[] = ['translation', 'gender', 'plural'];

  protected setMode(mode: TrainerMode): void {
    this.mode.set(mode);
  }

  protected modeLabel(mode: TrainerMode): string {
    const t = this.locale.t().wordsTrainer;
    switch (mode) {
      case 'translation':
        return t.modeTranslation;
      case 'gender':
        return t.modeGender;
      case 'plural':
        return t.modePlural;
    }
  }

  protected pick(ref: DeckRef): void {
    this.picked.emit({ ref, mode: this.mode() });
  }
}

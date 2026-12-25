import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CONTENT_LANG } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { CourseEmpty } from '../../layout/course-empty/course-empty';
import { LexiconService } from '../../lexicon/lexicon.service';
import { UserLevelService } from '../../lexicon/user-level.service';
import { deckLink, deckParams } from '../../words/deck-link';
import { DeckPicker } from '../../words/deck-picker/deck-picker';
import { DecksService } from '../../words/decks.service';

/**
 * The first page of the learning area. It answers one question, what to do now,
 * with one deck and one button. Everything else to train is folded below it.
 */
@Component({
  selector: 'app-today-page',
  imports: [CourseEmpty, DeckPicker, RouterLink],
  templateUrl: './today-page.html',
  styleUrl: './today-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TodayPage {
  private readonly decks = inject(DecksService);
  private readonly lexicon = inject(LexiconService);

  protected readonly locale = inject(LocaleService);
  protected readonly contentLang = CONTENT_LANG;
  protected readonly deckLink = deckLink;
  protected readonly deckParams = deckParams;

  protected readonly ready = this.decks.ready;
  protected readonly lexiconFailed = this.lexicon.failed;
  protected readonly catalogEmpty = this.lexicon.empty;
  protected readonly level = inject(UserLevelService).level;

  protected readonly next = this.decks.next;
  protected readonly continues = this.decks.continues;
  protected readonly hasDecks = computed(() => this.decks.groups('translation').length > 0);

  constructor() {
    this.decks.retry();
  }
}

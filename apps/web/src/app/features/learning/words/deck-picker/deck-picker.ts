import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CONTENT_LANG } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { deckLink, deckParams } from '../deck-link';
import { DecksService, isDue } from '../decks.service';

/** Every deck there is to train, in groups. Each one opens its session. */
@Component({
  selector: 'app-deck-picker',
  imports: [RouterLink],
  templateUrl: './deck-picker.html',
  styleUrl: './deck-picker.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DeckPicker {
  private readonly decks = inject(DecksService);

  protected readonly locale = inject(LocaleService);
  protected readonly contentLang = CONTENT_LANG;
  protected readonly deckLink = deckLink;
  protected readonly deckParams = deckParams;
  protected readonly isDue = isDue;

  protected readonly groups = computed(() => this.decks.groups('translation'));
}

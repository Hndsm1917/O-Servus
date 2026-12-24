import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingQuiz } from '../../landing/landing-quiz/landing-quiz';
import { Picture } from '../../landing/picture/picture';
import { WORD_PAIRS, type WordPair } from '../../landing/word-pairs';
import { KitSection } from '../kit-section/kit-section';

@Component({
  selector: 'app-kit-landing',
  imports: [KitSection, LandingQuiz, Picture],
  templateUrl: './kit-landing.html',
  styleUrl: './kit-landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KitLanding {
  protected readonly locale = inject(LocaleService);

  /** Two of the landing's own pairs and a long compound the card has to cope with. */
  protected readonly pairs = computed<(WordPair & { meaning: string })[]>(() => [
    ...WORD_PAIRS.slice(0, 2).map((pair) => ({
      ...pair,
      meaning: this.locale.t().landing.words.meanings[pair.picture]
    })),
    {
      picture: 'potato',
      austrian: 'Erdäpfelpüree',
      german: 'Kartoffelpüree',
      meaning: this.locale.t().styleGuide.landing.longPairNote
    }
  ]);
}

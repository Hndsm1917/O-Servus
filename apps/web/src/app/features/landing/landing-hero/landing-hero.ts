import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ScrollTo } from '../../../core/a11y/scroll-to.directive';
import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingQuiz } from '../landing-quiz/landing-quiz';

/** The promise in one line on the left, something to do at once on the right. */
@Component({
  selector: 'app-landing-hero',
  imports: [LandingQuiz, ScrollTo],
  templateUrl: './landing-hero.html',
  styleUrl: './landing-hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingHero {
  protected readonly locale = inject(LocaleService);
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingDay } from '../landing-day/landing-day';
import { LandingFaq } from '../landing-faq/landing-faq';
import { LandingHero } from '../landing-hero/landing-hero';
import { LandingPath } from '../landing-path/landing-path';
import { LandingSignup } from '../landing-signup/landing-signup';
import { Picture } from '../picture/picture';
import { WORD_PAIRS } from '../word-pairs';

@Component({
  selector: 'app-landing-page',
  imports: [LandingDay, LandingFaq, LandingHero, LandingPath, LandingSignup, Picture],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingPage {
  protected readonly locale = inject(LocaleService);
  protected readonly pairs = WORD_PAIRS;
}

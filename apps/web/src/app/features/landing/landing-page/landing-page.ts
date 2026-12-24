import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingFeatures } from '../landing-features/landing-features';
import { LandingHero } from '../landing-hero/landing-hero';
import { LandingSignup } from '../landing-signup/landing-signup';
import { ScrollTo } from '../../../core/a11y/scroll-to.directive';

@Component({
  selector: 'app-landing-page',
  imports: [LandingFeatures, LandingHero, LandingSignup, ScrollTo],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingPage {
  protected readonly locale = inject(LocaleService);
}

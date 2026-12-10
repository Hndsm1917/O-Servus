import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingHero } from '../landing-hero/landing-hero';
import { LandingParallax } from '../landing-parallax/landing-parallax';
import { LandingSignup } from '../landing-signup/landing-signup';
import { ScrollTo } from '../scroll-to.directive';

@Component({
  selector: 'app-landing-page',
  imports: [LandingHero, LandingParallax, LandingSignup, ScrollTo],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingPage {
  protected readonly locale = inject(LocaleService);
}

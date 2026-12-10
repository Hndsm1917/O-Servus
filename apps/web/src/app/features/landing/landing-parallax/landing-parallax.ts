import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingRidges } from '../landing-ridges/landing-ridges';
import { ScrollTo } from '../scroll-to.directive';

/**
 * The Austria band: a full-height statement that breaks the rhythm of the
 * page. The Alpine backdrop lives in LandingRidges, which the hero and the
 * sign-up section reuse at lower intensity.
 */
@Component({
  selector: 'app-landing-parallax',
  imports: [ScrollTo, LandingRidges],
  templateUrl: './landing-parallax.html',
  styleUrl: './landing-parallax.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'parallax' }
})
export class LandingParallax {
  protected readonly locale = inject(LocaleService);
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingRidges } from '../landing-ridges/landing-ridges';
import { ScrollTo } from '../scroll-to.directive';

@Component({
  selector: 'app-landing-hero',
  imports: [ScrollTo, LandingRidges],
  templateUrl: './landing-hero.html',
  styleUrl: './landing-hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'hero' }
})
export class LandingHero {
  protected readonly locale = inject(LocaleService);
}

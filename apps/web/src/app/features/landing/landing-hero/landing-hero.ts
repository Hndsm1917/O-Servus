import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { DemoTask } from '../demo-task/demo-task';
import { ScrollTo } from '../../../core/a11y/scroll-to.directive';

/** The promise on the left, a working exercise from the course on the right. */
@Component({
  selector: 'app-landing-hero',
  imports: [DemoTask, ScrollTo],
  templateUrl: './landing-hero.html',
  styleUrl: './landing-hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingHero {
  protected readonly locale = inject(LocaleService);
}

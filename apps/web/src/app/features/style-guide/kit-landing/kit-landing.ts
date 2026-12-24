import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { KitSection } from '../kit-section/kit-section';
import { DemoTask } from '../../landing/demo-task/demo-task';

@Component({
  selector: 'app-kit-landing',
  imports: [KitSection, DemoTask],
  templateUrl: './kit-landing.html',
  styleUrl: './kit-landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KitLanding {
  protected readonly locale = inject(LocaleService);

  /** Three of the landing's own pairs and a long compound the card has to cope with. */
  protected readonly pairs = computed(() => [
    ...this.locale.t().landing.austria.pairs.slice(0, 3),
    {
      austrian: 'Rauchfangkehrer',
      german: 'Schornsteinfeger',
      meaning: this.locale.t().styleGuide.landing.longPairNote
    }
  ]);
}

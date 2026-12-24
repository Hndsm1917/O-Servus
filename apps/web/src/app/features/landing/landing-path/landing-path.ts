import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';

/** Where a level stands on the trail, in percent of the drawing. */
const STOPS = [
  { level: 'A1', x: 10, y: 86 },
  { level: 'A2', x: 29, y: 74 },
  { level: 'B1', x: 50, y: 63 },
  { level: 'B2', x: 70, y: 43 },
  { level: 'C1', x: 87, y: 28 }
];

/** The five levels as a mountain trail: press one and see what you will be able to do. */
@Component({
  selector: 'app-landing-path',
  templateUrl: './landing-path.html',
  styleUrl: './landing-path.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingPath {
  protected readonly locale = inject(LocaleService);
  protected readonly stops = STOPS;

  protected readonly current = signal(0);
  protected readonly selected = computed(() => ({
    ...STOPS[this.current()],
    ...this.locale.t().landing.path.levels[this.current()]
  }));
}

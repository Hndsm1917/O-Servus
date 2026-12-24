import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { KitSection } from '../kit-section/kit-section';

/** Components both surfaces share: same markup, the tokens change the look. */
@Component({
  selector: 'app-kit-controls',
  imports: [KitSection],
  templateUrl: './kit-controls.html',
  styleUrl: './kit-controls.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KitControls {
  protected readonly locale = inject(LocaleService);

  protected readonly levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
  protected readonly level = signal('A2');
  protected readonly dots = [0, 1, 2, 3];
  protected readonly activeDot = signal(0);
  protected readonly sliderValue = signal(20);

  protected onSliderInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.sliderValue.set(Number(target.value));
  }
}

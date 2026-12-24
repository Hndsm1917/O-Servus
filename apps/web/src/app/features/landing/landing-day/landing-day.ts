import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../../../core/i18n/locale.service';
import { Picture } from '../picture/picture';

/**
 * What a day with the product looks like, in three large stills. They use the
 * colours of the learning surface and are hidden from assistive tech: the line
 * next to each one already says what it shows.
 */
@Component({
  selector: 'app-landing-day',
  imports: [Picture, RouterLink],
  templateUrl: './landing-day.html',
  styleUrl: './landing-day.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingDay {
  protected readonly locale = inject(LocaleService);
}

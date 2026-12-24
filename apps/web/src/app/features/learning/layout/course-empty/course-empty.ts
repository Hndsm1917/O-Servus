import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../../../../core/i18n/locale.service';

/**
 * Stands where course content would be while there is none: says why, and what
 * the learner can do in the meantime.
 */
@Component({
  selector: 'app-course-empty',
  imports: [RouterLink],
  templateUrl: './course-empty.html',
  styleUrl: './course-empty.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CourseEmpty {
  protected readonly locale = inject(LocaleService);
}

import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { UnitsService } from '../../units/units.service';

/**
 * The menu of the learning area: next to the page on a wide screen, a bar at
 * the lower edge on a phone, where a thumb reaches it.
 */
@Component({
  selector: 'app-aside',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './aside.html',
  styleUrl: './aside.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Aside {
  protected readonly locale = inject(LocaleService);

  /** A section without a single day would only lead to an apology. */
  private readonly hasCourse = toSignal(
    inject(UnitsService)
      .getUnits()
      .pipe(
        map((units) => units.length > 0),
        catchError(() => of(false))
      ),
    { initialValue: false }
  );

  protected readonly links = computed(() => {
    const t = this.locale.t().aside;
    return [
      { path: '/learning', label: t.today, exact: true },
      { path: '/learning/words', label: t.words, exact: false },
      ...(this.hasCourse() ? [{ path: '/learning/course', label: t.course, exact: false }] : []),
      { path: '/learning/profile', label: t.profile, exact: false }
    ];
  });
}

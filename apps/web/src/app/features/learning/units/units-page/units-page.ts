import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import type { Unit } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { CourseEmpty } from '../../layout/course-empty/course-empty';
import { SectionTabs } from '../../layout/section-tabs/section-tabs';
import { UnitsService } from '../units.service';

interface WeekGroup {
  week: number;
  units: Unit[];
}

@Component({
  selector: 'app-units-page',
  imports: [ContentLang, CourseEmpty, RouterLink, SectionTabs],
  templateUrl: './units-page.html',
  styleUrl: './units-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UnitsPage {
  private readonly unitsService = inject(UnitsService);

  protected readonly locale = inject(LocaleService);
  protected readonly units = toSignal(this.unitsService.getUnits(), { initialValue: null });

  protected readonly weeks = computed<WeekGroup[]>(() => {
    const groups = new Map<number, Unit[]>();

    for (const unit of this.units() ?? []) {
      const group = groups.get(unit.week) ?? [];
      group.push(unit);
      groups.set(unit.week, group);
    }

    return Array.from(groups.entries())
      .sort(([a], [b]) => a - b)
      .map(([week, units]) => ({ week, units: units.sort((a, b) => a.day - b.day) }));
  });
}

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { NodeStatus, RoadmapSelection } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { CourseEmpty } from '../../layout/course-empty/course-empty';
import { SectionTabs } from '../../layout/section-tabs/section-tabs';
import { RoadmapDetail } from '../roadmap-detail/roadmap-detail';
import { RoadmapService } from '../roadmap.service';

@Component({
  selector: 'app-roadmap-page',
  imports: [ContentLang, CourseEmpty, RoadmapDetail, SectionTabs],
  templateUrl: './roadmap-page.html',
  styleUrl: './roadmap-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RoadmapPage {
  private readonly roadmap = inject(RoadmapService);

  protected readonly locale = inject(LocaleService);
  protected readonly levels = this.roadmap.levels;
  protected readonly empty = computed(() => this.roadmap.loaded() && this.levels().length === 0);
  protected readonly note = this.roadmap.note;
  protected readonly failed = this.roadmap.failed;
  protected readonly loaded = this.roadmap.loaded;

  /** The first level with something left to do; levels without material do not count. */
  protected readonly currentLevel = computed(
    () =>
      this.levels().find((level) =>
        level.topics.some(({ progress }) => ['available', 'in-progress'].includes(progress.status))
      )?.id ?? null
  );

  protected readonly selected = signal<RoadmapSelection | null>(null);

  constructor() {
    this.roadmap.retry();
  }

  protected statusLabel(status: NodeStatus): string {
    const t = this.locale.t().roadmap;
    switch (status) {
      case 'done':
        return t.statusDone;
      case 'in-progress':
        return t.statusInProgress;
      case 'available':
        return t.statusAvailable;
      case 'planned':
        return t.statusPlanned;
    }
  }
}

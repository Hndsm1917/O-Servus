import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { RoadmapSelection } from '@o-servus/shared';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { Drawer } from '../../layout/drawer/drawer';

/**
 * Боковая панель с подробностями узла карты. Открывается по клику на тему
 * или экзамен; закрытие и фокус берёт на себя Drawer.
 */
@Component({
  selector: 'app-roadmap-detail',
  imports: [Drawer, RouterLink],
  templateUrl: './roadmap-detail.html',
  styleUrl: './roadmap-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RoadmapDetail {
  protected readonly locale = inject(LocaleService);

  readonly selection = input.required<RoadmapSelection>();
  readonly closed = output<void>();

  protected readonly heading = computed(() => {
    const selection = this.selection();
    return selection.kind === 'topic' ? selection.topic.title : selection.exam.title;
  });

  protected readonly progress = computed(() => {
    const selection = this.selection();
    return selection.kind === 'topic' ? selection.topic.progress : selection.exam.progress;
  });
}

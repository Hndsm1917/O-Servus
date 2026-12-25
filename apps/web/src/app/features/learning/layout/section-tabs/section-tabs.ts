import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { LocaleService } from '../../../../core/i18n/locale.service';

/**
 * The pages inside one section of the menu. They are links and not an ARIA tab
 * list: each one has its own address.
 */
@Component({
  selector: 'app-section-tabs',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './section-tabs.html',
  styleUrl: './section-tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SectionTabs {
  protected readonly locale = inject(LocaleService);

  readonly section = input.required<'words' | 'course'>();

  protected readonly links = computed(() => {
    const t = this.locale.t();
    return this.section() === 'words'
      ? [
          { path: '/learning/words', label: t.lexicon.title },
          { path: '/learning/words/lists', label: t.playlistsPage.title }
        ]
      : [
          { path: '/learning/course', label: t.unitsPage.title },
          { path: '/learning/course/map', label: t.roadmapPage.title }
        ];
  });
}

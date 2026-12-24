import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { LanguageSwitcher } from '../../../../core/i18n/language-switcher/language-switcher';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { ThemeService } from '../../../../core/theme/theme.service';

@Component({
  selector: 'app-aside',
  imports: [LanguageSwitcher, RouterLink, RouterLinkActive],
  templateUrl: './aside.html',
  styleUrl: './aside.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'dismissMenu()' }
})
export class Aside {
  private readonly menuButton = viewChild.required<ElementRef<HTMLElement>>('menuButton');

  protected readonly locale = inject(LocaleService);
  protected readonly theme = inject(ThemeService);

  /** Narrow screens only: on a wide one CSS shows the menu whatever this says. */
  protected readonly menuOpen = signal(false);

  protected readonly links = computed(() => {
    const t = this.locale.t();
    return [
      { path: '/learning/lexicon', label: t.aside.navLexicon },
      { path: '/learning/trainer', label: t.aside.navTrainer },
      { path: '/learning/playlists', label: t.aside.navPlaylists },
      { path: '/learning/units', label: t.aside.navUnits },
      { path: '/learning/profile', label: t.aside.navProfile },
      { path: '/learning/roadmap', label: t.aside.navRoadmap }
    ];
  });

  protected dismissMenu(): void {
    if (!this.menuOpen()) return;

    this.menuOpen.set(false);
    this.menuButton().nativeElement.focus();
  }
}

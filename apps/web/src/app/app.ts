import { ChangeDetectionStrategy, Component, inject, isDevMode } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { PageNavigation } from './core/a11y/page-navigation.service';
import { ScrollTo } from './core/a11y/scroll-to.directive';
import { DevNav } from './core/layout/dev-nav/dev-nav';
import { LocaleService } from './core/i18n/locale.service';
import { Resizer } from './core/resizer/resizer';
import { ThemeService } from './core/theme/theme.service';

@Component({
  selector: 'app-root',
  imports: [DevNav, Resizer, RouterOutlet, ScrollTo],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class App {
  // Injected eagerly (unused) so data-theme/data-contrast/lang are set on
  // <html> before the first paint instead of on first interaction.
  private readonly theme = inject(ThemeService);

  protected readonly navigation = inject(PageNavigation);
  protected readonly locale = inject(LocaleService);
  protected readonly isDevMode = isDevMode();
}

import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LanguageSwitcher } from '../../../../core/i18n/language-switcher/language-switcher';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { ScrollTo } from '../../../../core/a11y/scroll-to.directive';

@Component({
  selector: 'app-header',
  imports: [LanguageSwitcher, RouterLink, ScrollTo],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Header {
  protected readonly locale = inject(LocaleService);
}

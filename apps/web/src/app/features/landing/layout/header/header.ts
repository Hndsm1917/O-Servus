import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { ScrollTo } from '../../../../core/a11y/scroll-to.directive';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, ScrollTo],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Header {
  protected readonly locale = inject(LocaleService);

  protected readonly links = computed(() => [{ path: '/', label: this.locale.t().header.navHome }]);
}

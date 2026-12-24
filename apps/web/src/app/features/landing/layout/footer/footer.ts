import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Footer {
  protected readonly locale = inject(LocaleService);
  protected readonly year = new Date().getFullYear();
}

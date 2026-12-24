import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { LegalLinks } from '../../../../core/layout/legal-links/legal-links';

@Component({
  selector: 'app-footer',
  imports: [LegalLinks],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class Footer {
  protected readonly locale = inject(LocaleService);
  protected readonly year = new Date().getFullYear();
}

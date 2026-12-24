import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../../i18n/locale.service';

/**
 * Links to the Impressum and the privacy page. Every layout shows them: the law
 * wants them easy to find from any page (§ 25 MedienG).
 */
@Component({
  selector: 'app-legal-links',
  imports: [RouterLink],
  templateUrl: './legal-links.html',
  styleUrl: './legal-links.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LegalLinks {
  protected readonly locale = inject(LocaleService);
}

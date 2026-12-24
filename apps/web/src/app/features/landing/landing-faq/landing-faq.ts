import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';

/** What a careful visitor asks before signing up. Folded: it answers, it does not lecture. */
@Component({
  selector: 'app-landing-faq',
  templateUrl: './landing-faq.html',
  styleUrl: './landing-faq.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingFaq {
  protected readonly locale = inject(LocaleService);
}

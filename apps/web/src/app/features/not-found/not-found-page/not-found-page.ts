import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LocaleService } from '../../../core/i18n/locale.service';

/** For an address without a page. The frame around it, landing or learning, is the one it was looked for in. */
@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  templateUrl: './not-found-page.html',
  styleUrl: './not-found-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class NotFoundPage {
  protected readonly locale = inject(LocaleService);
}

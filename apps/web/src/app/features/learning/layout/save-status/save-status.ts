import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { allSaved } from '../../../../core/storage';

/**
 * Says that something is only in memory, because the browser is full or stores
 * nothing. It goes away by itself as soon as everything could be written.
 */
@Component({
  selector: 'app-save-status',
  templateUrl: './save-status.html',
  styleUrl: './save-status.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'save-status', '[class.save-status--empty]': 'saved()' }
})
export class SaveStatus {
  protected readonly locale = inject(LocaleService);

  protected readonly saved = allSaved;
  /** Without the advice, where the message must not cover what is being typed. */
  readonly brief = input(false);
}

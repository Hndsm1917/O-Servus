import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';

/**
 * Says that the last change is only in memory, because the browser is full or
 * stores nothing. It goes away by itself: the next change that can be saved
 * takes everything along.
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

  readonly saved = input.required<boolean>();
  /** Without the advice, where the message must not cover what is being typed. */
  readonly brief = input(false);
}

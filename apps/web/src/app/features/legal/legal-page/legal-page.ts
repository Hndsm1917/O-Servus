import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { LocaleService } from '../../../core/i18n/locale.service';
import type { LegalDocument } from '../legal-document';
import { LEGAL } from '../legal.config';

/** Impressum or Datenschutzerklärung: the route says which text to show. */
@Component({
  selector: 'app-legal-page',
  templateUrl: './legal-page.html',
  styleUrl: './legal-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LegalPage {
  protected readonly locale = inject(LocaleService);
  protected readonly document = inject(ActivatedRoute).snapshot.data['document'] as LegalDocument;
  protected readonly updated = `Stand: ${LEGAL.lastUpdated}`;
}

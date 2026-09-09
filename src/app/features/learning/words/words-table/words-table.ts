import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { WordIndexService } from '../word-index.service';

@Component({
  selector: 'app-words-table',
  templateUrl: './words-table.html',
  styleUrl: './words-table.scss',
  imports: [NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordsTable {
  private readonly index = inject(WordIndexService);

  protected readonly locale = inject(LocaleService);
  protected readonly words = this.index.all;
}

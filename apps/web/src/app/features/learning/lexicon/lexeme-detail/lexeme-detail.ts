import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { displayHeadword, type Lexeme, type PartOfSpeech } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { Drawer } from '../../layout/drawer/drawer';

/** Present-tense rows, in the order a German textbook prints them. */
const PRESENT_PERSONS = [
  { key: 'ich', pronoun: 'ich' },
  { key: 'du', pronoun: 'du' },
  { key: 'er', pronoun: 'er/sie/es' },
  { key: 'wir', pronoun: 'wir' },
  { key: 'ihr', pronoun: 'ihr' },
  { key: 'sie', pronoun: 'sie/Sie' }
] as const;

@Component({
  selector: 'app-lexeme-detail',
  imports: [ContentLang, Drawer],
  templateUrl: './lexeme-detail.html',
  styleUrl: './lexeme-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LexemeDetail {
  protected readonly locale = inject(LocaleService);

  readonly lexeme = input.required<Lexeme>();
  readonly closed = output<void>();

  protected readonly title = computed(() => displayHeadword(this.lexeme()));

  protected readonly presentForms = computed(() => {
    const verb = this.lexeme().verb;
    if (!verb) return [];

    return PRESENT_PERSONS.map(({ key, pronoun }) => ({ pronoun, form: verb.present[key] }));
  });

  protected partOfSpeechLabel(part: PartOfSpeech | null): string {
    if (!part) return '';
    return this.locale.t().lexicon.partsOfSpeech[part];
  }
}

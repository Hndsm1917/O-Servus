import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { isVerbEmpty } from '@o-servus/lexeme-rules';
import type { LexemeDraft, VerbDraft } from '@o-servus/shared';

import { TEXTS } from '../../../core/texts';
import { displayTitle } from '../word-options';

/**
 * The word as the lexicon of the site shows it (lexeme-detail in apps/web),
 * while it is being typed. Only what the site would get: forms of another part
 * of speech are left out.
 */
@Component({
  selector: 'app-word-preview',
  templateUrl: './word-preview.html',
  styleUrl: './word-preview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordPreview {
  readonly content = input.required<LexemeDraft>();
  /** Saved addresses: one that is still being typed would be requested letter by letter. */
  readonly imageUrl = input<string | null>(null);
  readonly audioUrl = input<string | null>(null);

  protected readonly texts = TEXTS;
  protected readonly title = computed(() => displayTitle(this.content()));

  protected readonly noun = computed(() => {
    const { partOfSpeech, noun } = this.content();
    return partOfSpeech === 'noun' && noun?.article ? noun : null;
  });

  protected readonly verb = computed(() => {
    const { partOfSpeech, verb } = this.content();
    return partOfSpeech === 'verb' && verb && !isVerbEmpty(verb) ? verb : null;
  });

  protected readonly degrees = computed(() => {
    const { partOfSpeech, adjective } = this.content();
    return partOfSpeech === 'adjective' && (adjective?.comparative || adjective?.superlative) ? adjective : null;
  });

  protected present({ present }: VerbDraft): { pronoun: string; form: string }[] {
    return (Object.keys(present) as (keyof VerbDraft['present'])[]).map((person) => ({
      pronoun: TEXTS.editor.pronouns[person],
      form: present[person]
    }));
  }
}

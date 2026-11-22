import { computed, inject, Injectable } from '@angular/core';

import type { Lexeme } from '../lexicon/models/lexeme.model';
import { LexiconService } from '../lexicon/lexicon.service';
import { isComplete, ownWordToWord } from './models/playlist.model';
import type { Word } from './models/word.model';
import { PlaylistsService } from './playlists.service';

/**
 * Flattens a lexeme into the shape the trainer works with. The trainer only
 * ever needs the headword, its noun forms and one example, so the richer
 * lexeme structure is narrowed here rather than threaded through every drill.
 */
function lexemeToWord(lexeme: Lexeme): Word {
  const [example] = lexeme.examples;

  return {
    id: lexeme.id,
    term: lexeme.headword,
    plural: lexeme.noun?.plural ?? null,
    gender: lexeme.noun?.article ?? null,
    article: lexeme.noun?.article ?? null,
    partOfSpeech: lexeme.partOfSpeech,
    translation: lexeme.translation,
    example: example?.text ?? null,
    exampleTranslation: example?.translation ?? null,
    unit: lexeme.level,
    isAustrian: lexeme.isAustrian
  };
}

/**
 * One place that answers "what can be drilled": the lexicon the learner has
 * unlocked, plus the words they wrote themselves. Locked levels are absent by
 * construction — a B2 word cannot turn up in an A2 learner's session.
 */
@Injectable({ providedIn: 'root' })
export class WordIndexService {
  private readonly lexicon = inject(LexiconService);
  private readonly playlists = inject(PlaylistsService);

  readonly all = computed<Word[]>(() => [
    ...this.lexicon.unlocked().map(lexemeToWord),
    ...this.playlists.ownWords().filter(isComplete).map(ownWordToWord)
  ]);

  readonly byId = computed(() => new Map(this.all().map((word) => [word.id, word])));

  readonly loaded = this.lexicon.loaded;

  resolve(ids: readonly string[]): Word[] {
    const index = this.byId();
    return ids.map((id) => index.get(id)).filter((word): word is Word => word !== undefined);
  }
}

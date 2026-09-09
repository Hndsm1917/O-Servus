import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { isComplete, ownWordToWord } from './models/playlist.model';
import type { Word } from './models/word.model';
import { PlaylistsService } from './playlists.service';
import { WordsService } from './words.service';

/**
 * One place that answers "what words exist" — the Notion snapshot plus the
 * user's own words. Every deck, including the ones built from units.json, is
 * ultimately a list of ids resolved against this index, so a hand-written word
 * behaves exactly like a synced one everywhere downstream.
 */
@Injectable({ providedIn: 'root' })
export class WordIndexService {
  private readonly words = inject(WordsService);
  private readonly playlists = inject(PlaylistsService);

  private readonly synced = toSignal(this.words.getWords(), { initialValue: [] as Word[] });

  readonly all = computed<Word[]>(() => [
    ...this.synced(),
    ...this.playlists.ownWords().filter(isComplete).map(ownWordToWord)
  ]);

  readonly byId = computed(() => new Map(this.all().map((word) => [word.id, word])));

  /** False only until the static snapshot arrives. */
  readonly loaded = computed(() => this.synced().length > 0);

  resolve(ids: readonly string[]): Word[] {
    const index = this.byId();
    return ids.map((id) => index.get(id)).filter((word): word is Word => word !== undefined);
  }
}

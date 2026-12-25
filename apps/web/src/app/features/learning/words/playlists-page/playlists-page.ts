import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Playlist } from '@o-servus/shared';

import { saveFile } from '../../../../core/files/save-file';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { PlaylistEditor } from '../playlist-editor/playlist-editor';
import { type OwnWordDraft, PlaylistsService } from '../playlists.service';
import { WordIndexService } from '../word-index.service';
import { wordListCsv, wordListFileName } from '../word-list-csv';
import { type LoadedList, WordListImport } from '../word-list-import/word-list-import';

interface Notice {
  text: 'loaded' | 'saved';
  name: string;
  count: number;
  /** Words of the list that are not in the file. */
  missing: number;
}

/**
 * Playlists on their own route. They started as a way to drill words from the
 * catalog, but they are equally a place for phrases and turns of speech the
 * learner collected themselves — which is why they no longer live inside the
 * word table.
 *
 * On the backend a playlist belongs to exactly one user
 * (see docs/lexicon-data-model.md §3).
 */
@Component({
  selector: 'app-playlists-page',
  imports: [PlaylistEditor, RouterLink, WordListImport],
  templateUrl: './playlists-page.html',
  styleUrl: './playlists-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' }
})
export class PlaylistsPage {
  private readonly playlists = inject(PlaylistsService);
  private readonly index = inject(WordIndexService);

  private readonly pageTitle = viewChild.required<ElementRef<HTMLElement>>('pageTitle');

  protected readonly locale = inject(LocaleService);
  protected readonly editingId = signal<string | null>(null);
  protected readonly loading = signal(false);
  /** What has just been done, at most one. A list, so that the same message again is announced again. */
  protected readonly notices = signal<readonly Notice[]>([]);

  protected readonly items = computed(() =>
    this.playlists.playlists().map((list) => ({
      ...list,
      /** Ids can outlive their lexeme, so count what actually resolves. */
      count: this.index.resolve(list.wordIds).length
    }))
  );

  /**
   * A drawer that closes gives the focus back to the button that opened it. Enter
   * still held down would press that button and open the drawer again.
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && event.repeat) event.preventDefault();
  }

  protected load(): void {
    this.notices.set([]);
    this.loading.set(true);
  }

  protected onLoaded({ title, count }: LoadedList): void {
    this.notices.set([{ text: 'loaded', name: title, count, missing: 0 }]);
  }

  /** Every row of the editor goes into the file, unfinished ones and words of the lexicon as well. */
  protected save(list: Playlist): void {
    const own = new Map(this.playlists.ownWords().map((word) => [word.id, word]));
    const lexicon = this.index.byId();
    const words = list.wordIds.flatMap<OwnWordDraft>((id) => own.get(id) ?? lexicon.get(id) ?? []);
    const t = this.locale.t();
    const name = wordListFileName(list.title, t.playlistEditor.newPlaylistName);

    saveFile(name, wordListCsv(words, t.wordListFile), 'text/csv;charset=utf-8');
    this.notices.set([
      { text: 'saved', name, count: words.length, missing: list.wordIds.length - words.length }
    ]);
  }

  protected create(): void {
    this.notices.set([]);
    this.editingId.set(this.playlists.createPlaylist(this.locale.t().playlistEditor.newPlaylistName));
  }

  protected edit(id: string): void {
    this.notices.set([]);
    this.editingId.set(id);
  }

  protected closeEditor(): void {
    const id = this.editingId();
    this.editingId.set(null);

    // Focus went back to "Edit", which disappears together with a deleted list.
    if (id && !this.playlists.playlist(id)) this.pageTitle().nativeElement.focus();
  }
}

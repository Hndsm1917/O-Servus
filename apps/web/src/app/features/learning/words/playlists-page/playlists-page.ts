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

import { LocaleService } from '../../../../core/i18n/locale.service';
import { PlaylistEditor } from '../playlist-editor/playlist-editor';
import { PlaylistsService } from '../playlists.service';
import { WordIndexService } from '../word-index.service';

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
  imports: [PlaylistEditor, RouterLink],
  templateUrl: './playlists-page.html',
  styleUrl: './playlists-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlaylistsPage {
  private readonly playlists = inject(PlaylistsService);
  private readonly index = inject(WordIndexService);

  private readonly pageTitle = viewChild.required<ElementRef<HTMLElement>>('pageTitle');

  protected readonly locale = inject(LocaleService);
  protected readonly editingId = signal<string | null>(null);

  protected readonly items = computed(() =>
    this.playlists.playlists().map((list) => ({
      ...list,
      /** Ids can outlive their lexeme, so count what actually resolves. */
      count: this.index.resolve(list.wordIds).length
    }))
  );

  protected create(): void {
    this.editingId.set(this.playlists.createPlaylist(this.locale.t().playlistEditor.newPlaylistName));
  }

  protected edit(id: string): void {
    this.editingId.set(id);
  }

  protected closeEditor(): void {
    const id = this.editingId();
    this.editingId.set(null);

    // Focus went back to "Edit", which disappears together with a deleted list.
    if (id && !this.playlists.playlist(id)) this.pageTitle().nativeElement.focus();
  }
}

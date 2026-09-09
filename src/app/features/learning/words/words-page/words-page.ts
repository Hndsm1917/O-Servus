import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { DeckPicker, type DeckPick } from '../deck-picker/deck-picker';
import { DecksService } from '../decks.service';
import type { DeckRef, TrainerMode } from '../models/deck.model';
import { PlaylistEditor } from '../playlist-editor/playlist-editor';
import { PlaylistsService } from '../playlists.service';
import { WordsTable } from '../words-table/words-table';
import { WordsTrainer } from '../words-trainer/words-trainer';

type WordsTab = 'table' | 'trainer';

@Component({
  selector: 'app-words-page',
  imports: [WordsTable, WordsTrainer, DeckPicker, PlaylistEditor],
  templateUrl: './words-page.html',
  styleUrl: './words-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordsPage {
  private readonly decks = inject(DecksService);
  private readonly playlists = inject(PlaylistsService);

  protected readonly locale = inject(LocaleService);
  protected readonly activeTab = signal<WordsTab>('table');

  protected readonly deckRef = signal<DeckRef | null>(null);
  protected readonly sessionMode = signal<TrainerMode>('translation');
  protected readonly editingPlaylistId = signal<string | null>(null);

  /**
   * Kept as a computed rather than a stored deck so that editing a playlist
   * mid-session — adding a word from the drawer — feeds straight back into the
   * running trainer.
   */
  protected readonly deck = computed(() => {
    const ref = this.deckRef();
    return ref ? this.decks.resolve(ref, this.sessionMode()) : null;
  });

  protected readonly deckWordIds = computed(() => this.deck()?.words.map((word) => word.id) ?? null);

  protected setTab(tab: WordsTab): void {
    this.activeTab.set(tab);
  }

  protected startSession(pick: DeckPick): void {
    this.sessionMode.set(pick.mode);
    this.deckRef.set(pick.ref);
  }

  protected leaveSession(): void {
    this.deckRef.set(null);
  }

  protected createPlaylist(): void {
    const id = this.playlists.createPlaylist(this.locale.t().playlistEditor.newPlaylistName);
    this.editingPlaylistId.set(id);
  }

  protected editPlaylist(id: string): void {
    this.editingPlaylistId.set(id);
  }

  protected closeEditor(): void {
    const id = this.editingPlaylistId();
    this.editingPlaylistId.set(null);

    // The playlist may have just been deleted from inside the drawer.
    if (id && this.deckRef()?.kind === 'playlist' && !this.playlists.playlist(id)) {
      this.deckRef.set(null);
    }
  }
}

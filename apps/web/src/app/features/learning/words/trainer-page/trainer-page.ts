import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';
import type { DeckRef, TrainerMode } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { DeckPicker, type DeckPick } from '../deck-picker/deck-picker';
import { DecksService } from '../decks.service';
import { PlaylistEditor } from '../playlist-editor/playlist-editor';
import { PlaylistsService } from '../playlists.service';
import { WordsTrainer } from '../words-trainer/words-trainer';

@Component({
  selector: 'app-trainer-page',
  imports: [ContentLang, DeckPicker, PlaylistEditor, WordsTrainer],
  templateUrl: './trainer-page.html',
  styleUrl: './trainer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainerPage {
  private readonly decks = inject(DecksService);
  private readonly playlists = inject(PlaylistsService);

  private readonly pageTitle = viewChild.required<ElementRef<HTMLElement>>('pageTitle');

  protected readonly locale = inject(LocaleService);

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

  protected startSession(pick: DeckPick): void {
    this.sessionMode.set(pick.mode);
    this.deckRef.set(pick.ref);
    // The deck list and the session replace each other.
    this.pageTitle().nativeElement.focus();
  }

  protected leaveSession(): void {
    this.deckRef.set(null);
    this.pageTitle().nativeElement.focus();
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

    // The playlist may have just been deleted from inside the drawer, and the
    // button that opened it with the playlist.
    if (id && !this.playlists.playlist(id)) {
      if (this.deckRef()?.kind === 'playlist') this.deckRef.set(null);
      this.pageTitle().nativeElement.focus();
    }
  }
}

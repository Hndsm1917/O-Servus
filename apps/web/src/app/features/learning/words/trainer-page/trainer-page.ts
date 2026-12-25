import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DECK_KINDS, type DeckRef, TRAINER_MODES, type TrainerMode } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { LegalLinks } from '../../../../core/layout/legal-links/legal-links';
import { DecksService } from '../decks.service';
import { PlaylistEditor } from '../playlist-editor/playlist-editor';
import { PlaylistsService } from '../playlists.service';
import { WordsTrainer } from '../words-trainer/words-trainer';

/**
 * A training session: one deck, one word at a time, one way out. The deck is in
 * the address, so a reload or a bookmark opens the same words again.
 */
@Component({
  selector: 'app-trainer-page',
  imports: [ContentLang, LegalLinks, PlaylistEditor, RouterLink, WordsTrainer],
  templateUrl: './trainer-page.html',
  styleUrl: './trainer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainerPage {
  private readonly decks = inject(DecksService);
  private readonly playlists = inject(PlaylistsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly params = toSignal(this.route.paramMap, { requireSync: true });

  protected readonly locale = inject(LocaleService);
  protected readonly ready = this.decks.ready;
  protected readonly editing = signal(false);
  protected readonly mode = signal<TrainerMode>(
    TRAINER_MODES.find((mode) => mode === this.route.snapshot.queryParamMap.get('mode')) ?? 'translation'
  );

  private readonly ref = computed<DeckRef | null>(() => {
    const kind = DECK_KINDS.find((item) => item === this.params().get('kind'));
    return kind ? { kind, id: this.params().get('id') ?? '' } : null;
  });

  /**
   * Computed rather than stored, so that a playlist edited during the session
   * feeds straight back into it. The mistakes are the exception: a right answer
   * takes a word off that list, and the card would be gone before its result.
   */
  protected readonly deck = computed(() => {
    const ref = this.ref();
    const mode = this.mode();
    if (!this.ready() || !ref) return null;

    const resolve = () => this.decks.resolve(ref, mode);
    return ref.kind === 'filter' && ref.id === 'hard' ? untracked(resolve) : resolve();
  });

  protected readonly deckWordIds = computed(() => this.deck()?.words.map((word) => word.id) ?? null);

  constructor() {
    effect(() => {
      const ref = this.deck()?.ref;
      const mode = this.mode();
      if (ref) untracked(() => this.decks.start(ref, mode));
    });
  }

  protected closeEditor(id: string): void {
    this.editing.set(false);

    // Deleted from inside the drawer: there is nothing left to train here.
    if (!this.playlists.playlist(id)) void this.router.navigateByUrl('/learning');
  }
}

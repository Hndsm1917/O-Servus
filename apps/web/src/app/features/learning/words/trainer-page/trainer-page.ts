import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DECK_KINDS, type DeckRef, sameDeck, TRAINER_MODES, type TrainerMode } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { LegalLinks } from '../../../../core/layout/legal-links/legal-links';
import { deckParams } from '../deck-link';
import { DecksService, type FilterDeckId, isDue } from '../decks.service';
import { SaveStatus } from '../../layout/save-status/save-status';
import { PlaylistEditor } from '../playlist-editor/playlist-editor';
import { PlaylistsService } from '../playlists.service';
import { WordsProgressService } from '../words-progress.service';
import { WordsTrainer } from '../words-trainer/words-trainer';

/**
 * A training session: one deck, one word at a time, one way out. The deck and the
 * mode are in the address, so a reload or a bookmark opens the same words again.
 */
@Component({
  selector: 'app-trainer-page',
  imports: [ContentLang, LegalLinks, PlaylistEditor, RouterLink, SaveStatus, WordsTrainer],
  templateUrl: './trainer-page.html',
  styleUrl: './trainer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TrainerPage {
  private readonly decks = inject(DecksService);
  private readonly playlists = inject(PlaylistsService);
  private readonly progress = inject(WordsProgressService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly locale = inject(LocaleService);
  protected readonly editingId = signal<string | null>(null);
  /** Both the answers and the list that is edited here. */
  protected readonly saved = computed(() => this.progress.saved() && this.playlists.saved());
  protected readonly mode = linkedSignal<TrainerMode>(
    () => TRAINER_MODES.find((mode) => mode === this.query().get('mode')) ?? 'translation'
  );

  private readonly ref = computed<DeckRef | null>(() => {
    const kind = DECK_KINDS.find((item) => item === this.params().get('kind'));
    return kind ? { kind, id: this.params().get('id') ?? '' } : null;
  });

  /**
   * Computed rather than stored, so that a playlist edited during the session
   * feeds straight back into it. Mistakes and words to repeat are the exception: a
   * right answer takes a word off these lists, and the card would be gone before
   * its result. They are put together anew when the next day begins.
   */
  protected readonly deck = computed(() => {
    const ref = this.ref();
    const mode = this.mode();
    if (!ref || this.decks.state(ref) === 'loading') return null;

    const resolve = () => this.decks.resolve(ref, mode);
    this.progress.today();
    return isDue(ref) || isHard(ref) ? untracked(resolve) : resolve();
  });

  protected readonly deckWordIds = computed(() => this.deck()?.words.map((word) => word.id) ?? null);

  /** Why a deck of the trainer itself has no words: "no words fit this mode" would be wrong. */
  protected readonly emptyNote = computed(() => {
    const ref = this.ref();
    const t = this.locale.t().trainerPage;
    if (ref && isDue(ref)) return t.nothingDue;
    return ref && isHard(ref) ? t.noMistakes : null;
  });

  protected readonly view = computed<'loading' | 'failed' | 'gone' | 'words'>(() => {
    const ref = this.ref();
    const deck = this.deck();
    if (!ref) return 'gone';

    const state = this.decks.state(ref);
    if (state === 'loading') return 'loading';
    if (deck && (state === 'ready' || deck.words.length > 0)) return 'words';

    // Own lists are in the browser: one that is not here was deleted.
    return state === 'failed' && (deck || ref.kind !== 'playlist') ? 'failed' : 'gone';
  });

  /**
   * What Today continues with. It changes with the address and the mode only: a
   * list edited in another tab must not make a forgotten session the last one.
   */
  private readonly opened = computed(
    () => {
      const deck = this.deck();
      return deck && deck.words.length > 0 ? { ref: deck.ref, mode: this.mode() } : null;
    },
    { equal: (a, b) => a?.mode === b?.mode && sameDeck(a?.ref ?? null, b?.ref ?? null) }
  );

  constructor() {
    this.decks.retry();

    effect(() => {
      const opened = this.opened();
      if (opened) untracked(() => this.decks.start(opened.ref, opened.mode));
    });
  }

  protected setMode(mode: TrainerMode): void {
    this.mode.set(mode);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: deckParams(mode),
      replaceUrl: true,
      scroll: 'manual'
    });
  }

  protected closeEditor(): void {
    const id = this.editingId();
    this.editingId.set(null);

    // Deleted from inside the drawer: there is nothing left to train here.
    if (id && !this.playlists.playlist(id)) void this.router.navigateByUrl('/learning');
  }
}

function isHard({ kind, id }: DeckRef): boolean {
  return kind === 'filter' && id === ('hard' satisfies FilterDeckId);
}

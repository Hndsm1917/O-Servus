import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
  viewChildren
} from '@angular/core';
import type { ElementRef } from '@angular/core';
import { isComplete, isOwnWord, type OwnWord, type Word, type WordGender } from '@o-servus/shared';

import { ContentLang } from '../../../../core/i18n/content-lang.directive';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { Drawer } from '../../layout/drawer/drawer';
import { SaveStatus } from '../../layout/save-status/save-status';
import { LexiconService } from '../../lexicon/lexicon.service';
import { PlaylistsService } from '../playlists.service';
import { WordIndexService } from '../word-index.service';

const MAX_SUGGESTIONS = 8;

/** A row is either a word the user owns and can edit, or a read-only one
 * borrowed from the course dictionary. */
export type PlaylistRow =
  | { kind: 'own'; id: string; word: OwnWord; complete: boolean }
  | { kind: 'dictionary'; id: string; word: Word };

/**
 * Edits one playlist as a list of rows. "+" drops an empty row in and puts the
 * cursor in it, so adding a word is one keystroke plus typing — the word you
 * just heard goes in before you lose it.
 */
@Component({
  selector: 'app-playlist-editor',
  imports: [ContentLang, Drawer, SaveStatus],
  templateUrl: './playlist-editor.html',
  styleUrl: './playlist-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown)': 'onKeydown($event)' }
})
export class PlaylistEditor {
  private readonly playlists = inject(PlaylistsService);
  private readonly index = inject(WordIndexService);
  private readonly injector = inject(Injector);

  protected readonly locale = inject(LocaleService);
  protected readonly saved = this.playlists.saved;
  /** Without course words there is nothing to search in. */
  protected readonly catalogEmpty = inject(LexiconService).empty;

  readonly playlistId = input.required<string>();
  readonly closed = output<void>();

  protected readonly genders: WordGender[] = ['der', 'die', 'das'];

  protected readonly playlist = computed(() =>
    this.playlists.playlists().find((list) => list.id === this.playlistId())
  );

  protected readonly rows = computed<PlaylistRow[]>(() => {
    const list = this.playlist();
    if (!list) return [];

    const own = new Map(this.playlists.ownWords().map((word) => [word.id, word]));
    const dictionary = this.index.byId();

    return list.wordIds.flatMap<PlaylistRow>((id) => {
      const mine = own.get(id);
      if (mine) return [{ kind: 'own', id, word: mine, complete: isComplete(mine) }];

      const word = dictionary.get(id);
      return word ? [{ kind: 'dictionary', id, word }] : [];
    });
  });

  /** The row whose example is open, one at a time: a list can have 2000 of them. */
  protected readonly detailsOf = signal<string | null>(null);

  protected readonly search = signal('');

  /** Dictionary words matching the search box, minus the ones already added. */
  protected readonly suggestions = computed(() => {
    const query = this.search().trim().toLowerCase();
    if (query.length < 2) return [];

    const present = new Set(this.playlist()?.wordIds ?? []);

    return this.index
      .all()
      .filter(
        (word) =>
          !present.has(word.id) &&
          !isOwnWord(word.id) &&
          (word.term.toLowerCase().includes(query) ||
            word.translation.toLowerCase().includes(query))
      )
      .slice(0, MAX_SUGGESTIONS);
  });

  private readonly drawer = viewChild(Drawer);
  private readonly termInputs = viewChildren<ElementRef<HTMLInputElement>>('termInput');
  /** Says that the list was deleted in another tab. */
  private readonly gone = viewChild<ElementRef<HTMLElement>>('gone');

  constructor() {
    // The field that had the focus went away with the list.
    effect(() => this.gone()?.nativeElement.focus());
  }

  /** "+" anywhere in the drawer adds a row, unless you're typing in a field. */
  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== '+') return;

    const target = event.target as HTMLElement | null;
    if (target?.matches('input:not([type=checkbox]), textarea, select')) return;

    event.preventDefault();
    this.addRow();
  }

  protected addRow(): void {
    const id = this.playlists.addOwnWord(this.playlistId());

    afterNextRender(
      () => {
        this.termInputs()
          .find((input) => input.nativeElement.dataset['termFor'] === id)
          ?.nativeElement.focus();
      },
      { injector: this.injector }
    );
  }

  protected rename(title: string): void {
    this.playlists.renamePlaylist(this.playlistId(), title);
  }

  protected setTerm(wordId: string, term: string): void {
    this.playlists.updateOwnWord(wordId, { term });
  }

  protected setTranslation(wordId: string, translation: string): void {
    this.playlists.updateOwnWord(wordId, { translation });
  }

  protected setPlural(wordId: string, plural: string): void {
    this.playlists.updateOwnWord(wordId, { plural });
  }

  protected setArticle(wordId: string, value: string): void {
    this.playlists.updateOwnWord(wordId, { article: value === '' ? null : (value as WordGender) });
  }

  protected setExample(wordId: string, example: string): void {
    this.playlists.updateOwnWord(wordId, { example: example.trim() ? example : null });
  }

  protected setExampleTranslation(wordId: string, text: string): void {
    this.playlists.updateOwnWord(wordId, { exampleTranslation: text.trim() ? text : null });
  }

  protected setAustrian(wordId: string, isAustrian: boolean): void {
    this.playlists.updateOwnWord(wordId, { isAustrian });
  }

  protected toggleDetails(wordId: string): void {
    this.detailsOf.update((open) => (open === wordId ? null : wordId));
  }

  protected addExisting(wordId: string): void {
    this.playlists.addExistingWord(this.playlistId(), wordId);
    this.search.set('');
  }

  /** Focus goes to the heading, not to the next "×": a second press must not delete more. */
  protected remove(wordId: string): void {
    this.playlists.removeWord(this.playlistId(), wordId);
  }

  protected deletePlaylist(): void {
    this.playlists.deletePlaylist(this.playlistId());
    this.drawer()?.close();
    // <dialog> reports closing a moment later, when the drawer is gone already.
    this.closed.emit();
  }
}

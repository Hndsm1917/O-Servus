import { computed, Injectable } from '@angular/core';
import {
  emptyDocument,
  isOwnWord,
  OWN_WORD_PREFIX,
  type OwnWord,
  type Playlist,
  type PlaylistsDocument
} from '@o-servus/shared';

import { persistedSignal, writeStorage } from '../../../core/storage';

const STORAGE_KEY = 'o-servus-playlists';

export type OwnWordDraft = Omit<OwnWord, 'id' | 'createdAt'>;

/**
 * Owns everything the user authored: their playlists and the words they typed
 * in by hand.
 *
 * Unlike progress — which can always be re-earned by studying — this is data
 * that exists nowhere else, so it is written as one JSON document and can be
 * exported. The persisted signal below is the only place that knows about
 * storage; swapping in an HTTP backend later shouldn't touch anything
 * above it.
 */
@Injectable({ providedIn: 'root' })
export class PlaylistsService {
  private readonly doc = persistedSignal<PlaylistsDocument>(STORAGE_KEY, {
    fallback: emptyDocument(),
    parse: (raw) => {
      const parsed: unknown = JSON.parse(raw);
      return this.isDocument(parsed) ? parsed : undefined;
    },
    serialize: (doc) => JSON.stringify(doc)
  });

  readonly playlists = computed(() => this.doc().playlists);
  readonly ownWords = computed(() => this.doc().ownWords);

  playlist(id: string): Playlist | undefined {
    return this.doc().playlists.find((list) => list.id === id);
  }

  createPlaylist(title: string): string {
    const playlist = this.newPlaylist(title, []);
    this.commit({ ...this.doc(), playlists: [...this.doc().playlists, playlist] });
    return playlist.id;
  }

  /**
   * A new list with all its words at once, as it comes from a file. The lists
   * that are there already stay as they are. Returns false and adds nothing when
   * the browser has no room: the list would be gone after the next reload.
   */
  addList(title: string, drafts: readonly OwnWordDraft[]): boolean {
    const words = drafts.map((draft) => this.newWord(draft));
    const doc: PlaylistsDocument = {
      ...this.doc(),
      ownWords: [...this.doc().ownWords, ...words],
      playlists: [...this.doc().playlists, this.newPlaylist(title, words.map(({ id }) => id))]
    };
    if (!writeStorage(STORAGE_KEY, JSON.stringify(doc))) return false;

    this.commit(doc);
    return true;
  }

  renamePlaylist(id: string, title: string): void {
    const trimmed = title.trim();
    if (!trimmed) return;

    this.commit({
      ...this.doc(),
      playlists: this.doc().playlists.map((list) =>
        list.id === id ? { ...list, title: trimmed } : list
      )
    });
  }

  deletePlaylist(id: string): void {
    const doc = this.doc();
    const removed = doc.playlists.find((list) => list.id === id);
    if (!removed) return;

    const playlists = doc.playlists.filter((list) => list.id !== id);
    this.commit({ ...doc, playlists, ownWords: this.pruneOwnWords(doc.ownWords, playlists) });
  }

  /**
   * Adds a word to the playlist and returns its id. Blank fields are allowed
   * on purpose: "+" drops an empty row into the list that the user then fills
   * in, and a half-typed row must survive until they finish it.
   */
  addOwnWord(playlistId: string, draft: Partial<OwnWordDraft> = {}): string {
    const word = this.newWord(draft);
    const doc = this.doc();
    this.commit({
      ...doc,
      ownWords: [...doc.ownWords, word],
      playlists: doc.playlists.map((list) =>
        list.id === playlistId ? { ...list, wordIds: [...list.wordIds, word.id] } : list
      )
    });

    return word.id;
  }

  /** Merges one or more fields into an own word as it's being edited. */
  updateOwnWord(wordId: string, patch: Partial<OwnWordDraft>): void {
    this.commit({
      ...this.doc(),
      ownWords: this.doc().ownWords.map((word) =>
        word.id === wordId
          ? {
              ...word,
              ...patch,
              plural: patch.plural === undefined ? word.plural : patch.plural?.trim() || null
            }
          : word
      )
    });
  }

  /** Adds an existing dictionary word to a playlist; ignores duplicates. */
  addExistingWord(playlistId: string, wordId: string): void {
    this.commit({
      ...this.doc(),
      playlists: this.doc().playlists.map((list) =>
        list.id === playlistId && !list.wordIds.includes(wordId)
          ? { ...list, wordIds: [...list.wordIds, wordId] }
          : list
      )
    });
  }

  removeWord(playlistId: string, wordId: string): void {
    const doc = this.doc();
    const playlists = doc.playlists.map((list) =>
      list.id === playlistId ? { ...list, wordIds: list.wordIds.filter((id) => id !== wordId) } : list
    );

    this.commit({ ...doc, playlists, ownWords: this.pruneOwnWords(doc.ownWords, playlists) });
  }

  exportJson(): string {
    return JSON.stringify(this.doc(), null, 2);
  }

  /**
   * An own word only exists to be in a playlist, so once the last reference to
   * it goes the word goes too — otherwise the document accumulates invisible
   * entries the user has no way to see or delete.
   */
  private pruneOwnWords(ownWords: OwnWord[], playlists: Playlist[]): OwnWord[] {
    const referenced = new Set(playlists.flatMap((list) => list.wordIds));
    return ownWords.filter((word) => referenced.has(word.id));
  }

  private newPlaylist(title: string, wordIds: string[]): Playlist {
    return {
      id: `pl-${crypto.randomUUID()}`,
      title: title.trim() || 'Neue Liste',
      wordIds,
      createdAt: new Date().toISOString()
    };
  }

  private newWord(draft: Partial<OwnWordDraft>): OwnWord {
    return {
      ...draft,
      id: `${OWN_WORD_PREFIX}${crypto.randomUUID()}`,
      term: draft.term?.trim() ?? '',
      translation: draft.translation?.trim() ?? '',
      article: draft.article ?? null,
      plural: draft.plural?.trim() || null,
      createdAt: new Date().toISOString()
    };
  }

  private commit(doc: PlaylistsDocument): void {
    this.doc.set(doc);
  }

  private isDocument(value: unknown): value is PlaylistsDocument {
    if (typeof value !== 'object' || value === null) return false;

    const doc = value as Partial<PlaylistsDocument>;
    return (
      doc.version === 1 &&
      Array.isArray(doc.ownWords) &&
      Array.isArray(doc.playlists) &&
      doc.ownWords.every((word) => typeof word?.id === 'string' && isOwnWord(word.id)) &&
      doc.playlists.every((list) => typeof list?.id === 'string' && Array.isArray(list.wordIds))
    );
  }
}

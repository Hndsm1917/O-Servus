import { computed, Injectable, signal } from '@angular/core';

import {
  emptyDocument,
  isOwnWord,
  OWN_WORD_PREFIX,
  type OwnWord,
  type Playlist,
  type PlaylistsDocument
} from './models/playlist.model';
import type { WordGender } from './models/word.model';

const STORAGE_KEY = 'o-servus-playlists';

export interface OwnWordDraft {
  term: string;
  translation: string;
  article: WordGender;
  plural: string | null;
}

/**
 * Owns everything the user authored: their playlists and the words they typed
 * in by hand.
 *
 * Unlike progress — which can always be re-earned by studying — this is data
 * that exists nowhere else, so it is written as one JSON document and can be
 * exported. The read/write pair below is the only place that knows about
 * localStorage; swapping in an HTTP backend later shouldn't touch anything
 * above it.
 */
@Injectable({ providedIn: 'root' })
export class PlaylistsService {
  private readonly doc = signal<PlaylistsDocument>(this.read());

  readonly playlists = computed(() => this.doc().playlists);
  readonly ownWords = computed(() => this.doc().ownWords);

  playlist(id: string): Playlist | undefined {
    return this.doc().playlists.find((list) => list.id === id);
  }

  createPlaylist(title: string): string {
    const id = `pl-${crypto.randomUUID()}`;
    const playlist: Playlist = {
      id,
      title: title.trim() || 'Neue Liste',
      wordIds: [],
      createdAt: new Date().toISOString()
    };

    this.commit({ ...this.doc(), playlists: [...this.doc().playlists, playlist] });
    return id;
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
    const word: OwnWord = {
      id: `${OWN_WORD_PREFIX}${crypto.randomUUID()}`,
      term: draft.term?.trim() ?? '',
      translation: draft.translation?.trim() ?? '',
      article: draft.article ?? null,
      plural: draft.plural?.trim() || null,
      createdAt: new Date().toISOString()
    };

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

  /** Replaces the whole document. Returns false when the JSON isn't ours. */
  importJson(raw: string): boolean {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!this.isDocument(parsed)) return false;

      this.commit(parsed);
      return true;
    } catch {
      return false;
    }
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

  private commit(doc: PlaylistsDocument): void {
    this.doc.set(doc);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // Quota or a privacy mode that blocks writes — keep the in-memory state
      // so the session still works rather than losing what was just typed.
    }
  }

  private read(): PlaylistsDocument {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyDocument();

      const parsed: unknown = JSON.parse(raw);
      return this.isDocument(parsed) ? parsed : emptyDocument();
    } catch {
      return emptyDocument();
    }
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

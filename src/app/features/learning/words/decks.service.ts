import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

import { LocaleService } from '../../../core/i18n/locale.service';
import type { Unit } from '../units/models/unit.model';
import { UnitsService } from '../units/units.service';
import {
  type Deck,
  type DeckGroup,
  type DeckRef,
  type DeckSummary,
  isEligible,
  type TrainerMode
} from './models/deck.model';
import type { Word } from './models/word.model';
import { PlaylistsService } from './playlists.service';
import { WordIndexService } from './word-index.service';
import { WordsProgressService } from './words-progress.service';

/** Ids of the built-in filter decks. */
export type FilterDeckId = 'all' | 'nouns' | 'austrian' | 'hard';

/**
 * Turns the four axes the user can pick from — their own playlists, the days
 * of the course, the Lektionen the vocabulary is grouped by, and a few
 * standing filters — into one uniform list of decks.
 *
 * Days and Lektionen deliberately coexist: they don't agree (day 1 pulls a
 * word from Lektion 6, days 7 and 14 are week reviews), and 26 words belong to
 * no day at all, so only the Lektion axis reaches the whole dictionary.
 */
@Injectable({ providedIn: 'root' })
export class DecksService {
  private readonly index = inject(WordIndexService);
  private readonly playlistsStore = inject(PlaylistsService);
  private readonly progress = inject(WordsProgressService);
  private readonly locale = inject(LocaleService);
  private readonly unitsService = inject(UnitsService);

  private readonly units = toSignal(this.unitsService.getUnits(), { initialValue: [] as Unit[] });

  private readonly lessons = computed(() => {
    const byLesson = new Map<string, string[]>();

    for (const word of this.index.all()) {
      if (!word.unit) continue;
      byLesson.set(word.unit, [...(byLesson.get(word.unit) ?? []), word.id]);
    }

    return [...byLesson.entries()].sort(([a], [b]) => this.lessonOrder(a) - this.lessonOrder(b));
  });

  /** Every deck the picker shows, with counts already narrowed to one mode. */
  groups(mode: TrainerMode): DeckGroup[] {
    const t = this.locale.t().decks;

    return [
      {
        id: 'playlists',
        title: t.groupPlaylists,
        decks: this.playlistsStore.playlists().map((list) =>
          this.summarise({ kind: 'playlist', id: list.id }, list.title, null, list.wordIds, mode, true)
        )
      },
      {
        id: 'days',
        title: t.groupDays,
        decks: this.units().map((unit) =>
          this.summarise(
            { kind: 'day', id: String(unit.day) },
            `${this.locale.t().unitsPage.dayPrefix} ${unit.day}`,
            unit.title,
            unit.wordIds,
            mode
          )
        )
      },
      {
        id: 'lessons',
        title: t.groupLessons,
        decks: this.lessons().map(([lesson, wordIds]) =>
          this.summarise({ kind: 'lesson', id: lesson }, lesson, null, wordIds, mode)
        )
      },
      {
        id: 'filters',
        title: t.groupFilters,
        decks: (['all', 'nouns', 'austrian', 'hard'] as FilterDeckId[]).map((id) =>
          this.summarise(
            { kind: 'filter', id },
            t.filterTitles[id],
            t.filterSubtitles[id],
            this.filterWords(id, mode).map((word) => word.id),
            mode
          )
        )
      }
    ];
  }

  /** Resolves a picked deck to its words. Null when it no longer exists. */
  resolve(ref: DeckRef, mode: TrainerMode): Deck | null {
    const t = this.locale.t().decks;

    switch (ref.kind) {
      case 'playlist': {
        const list = this.playlistsStore.playlist(ref.id);
        if (!list) return null;
        return { ref, title: list.title, words: this.index.resolve(list.wordIds), editable: true };
      }
      case 'day': {
        const unit = this.units().find((item) => String(item.day) === ref.id);
        if (!unit) return null;
        return {
          ref,
          title: `${this.locale.t().unitsPage.dayPrefix} ${unit.day} · ${unit.title}`,
          words: this.index.resolve(unit.wordIds),
          editable: false
        };
      }
      case 'lesson': {
        const words = this.index.all().filter((word) => word.unit === ref.id);
        if (words.length === 0) return null;
        return { ref, title: ref.id, words, editable: false };
      }
      case 'filter': {
        const id = ref.id as FilterDeckId;
        if (!t.filterTitles[id]) return null;
        return { ref, title: t.filterTitles[id], words: this.filterWords(id, mode), editable: false };
      }
    }
  }

  private filterWords(id: FilterDeckId, mode: TrainerMode): Word[] {
    const all = this.index.all();

    switch (id) {
      case 'all':
        return all;
      case 'nouns':
        return all.filter((word) => word.gender !== null);
      case 'austrian':
        return all.filter((word) => word.isAustrian);
      case 'hard': {
        // Wrong at least once and not since learned — the list shrinks as the
        // user gets them right, which is the point of drilling it.
        const missed = this.progress.missed(mode)();
        const known = this.progress.known(mode)();
        return all.filter((word) => missed.has(word.id) && !known.has(word.id));
      }
    }
  }

  private summarise(
    ref: DeckRef,
    title: string,
    subtitle: string | null,
    wordIds: readonly string[],
    mode: TrainerMode,
    editable = false
  ): DeckSummary {
    const eligible = this.index.resolve(wordIds).filter((word) => isEligible(word, mode));
    const known = this.progress.known(mode)();
    const knownCount = eligible.filter((word) => known.has(word.id)).length;

    return {
      ref,
      title,
      subtitle,
      total: eligible.length,
      known: knownCount,
      percent: eligible.length === 0 ? 0 : Math.round((knownCount / eligible.length) * 100),
      editable
    };
  }

  /** "Lektion 10" must sort after "Lektion 9", not between 1 and 2. */
  private lessonOrder(lesson: string): number {
    const match = /\d+/.exec(lesson);
    return match ? Number(match[0]) : Number.MAX_SAFE_INTEGER;
  }
}

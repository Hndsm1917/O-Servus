import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of, startWith, Subject, switchMap } from 'rxjs';
import {
  type Deck,
  DECK_KINDS,
  type DeckGroup,
  type DeckRef,
  type DeckSummary,
  isEligible,
  type LevelId,
  LEVELS,
  sameDeck,
  TRAINER_MODES,
  type TrainerMode,
  type Unit,
  type Word
} from '@o-servus/shared';

import { LocaleService } from '../../../core/i18n/locale.service';
import { persistedSignal } from '../../../core/storage';
import { LexiconService } from '../lexicon/lexicon.service';
import { UnitsService } from '../units/units.service';
import { PlaylistsService } from './playlists.service';
import { WordIndexService } from './word-index.service';
import { WordsProgressService } from './words-progress.service';

/** Ids of the built-in filter decks. */
export type FilterDeckId = 'due' | 'all' | 'nouns' | 'austrian' | 'hard';

/** The deck that was opened last. */
interface StartedDeck {
  ref: DeckRef;
  mode: TrainerMode;
}

/**
 * Turns the four axes the user can pick from — their own playlists, the days
 * of the course, the levels the vocabulary is grouped by, and a few
 * standing filters — into one uniform list of decks.
 *
 * Days and levels deliberately coexist: a day is the unit of work, a level is
 * the unit of knowledge, and they do not line up — a day mixes levels, and
 * plenty of lexemes belong to no day at all.
 */
@Injectable({ providedIn: 'root' })
export class DecksService {
  private readonly index = inject(WordIndexService);
  private readonly lexicon = inject(LexiconService);
  private readonly playlistsStore = inject(PlaylistsService);
  private readonly progress = inject(WordsProgressService);
  private readonly locale = inject(LocaleService);
  private readonly unitsService = inject(UnitsService);

  // Days that cannot be loaded are no reason to hide the other decks.
  private readonly retries = new Subject<void>();
  private readonly answer = toSignal(
    this.retries.pipe(
      startWith(undefined),
      switchMap(() => this.unitsService.getUnits().pipe(catchError(() => of('failed' as const))))
    ),
    { initialValue: null }
  );
  private readonly units = computed<Unit[]>(() => {
    const answer = this.answer();
    return answer === null || answer === 'failed' ? [] : answer;
  });

  private readonly started = persistedSignal<StartedDeck | null>('o-servus-current-deck', {
    fallback: null,
    parse: startedDeck,
    serialize: (deck) => JSON.stringify(deck)
  });

  /** Everything has arrived or failed: from here on a suggestion does not change by itself. */
  readonly ready = computed(() => this.index.loaded() && this.answer() !== null);

  // By CEFR level, the gradation the learner sees.
  private readonly levels = computed(() => {
    const byLevel = new Map<string, string[]>();

    for (const word of this.index.all()) {
      if (!word.unit) continue;
      byLevel.set(word.unit, [...(byLevel.get(word.unit) ?? []), word.id]);
    }

    return [...byLevel.entries()].sort(
      ([a], [b]) => LEVELS.indexOf(a as LevelId) - LEVELS.indexOf(b as LevelId)
    );
  });

  /** The mode in which there are mistakes to work on. */
  private readonly hardMode = computed(() => this.modeWith('hard'));

  /** The mode in which there are words to repeat. */
  private readonly dueMode = computed(() => this.modeWith('due'));

  /** How much there is to repeat, by mode. Modes without anything are left out. */
  readonly due = computed(() =>
    TRAINER_MODES.map((mode) => ({ mode, count: this.eligible('due', mode).length })).filter(({ count }) => count > 0)
  );

  /**
   * What to learn now: first the words to repeat, before they are forgotten. Then
   * the deck that was opened last, as long as something in it is left, then
   * whatever comes first: own lists, the days of the course, the Austrian words,
   * the levels from the lowest. Null when there is nothing left for today.
   */
  readonly next = computed<DeckSummary | null>(() => {
    const groups = this.groups('translation');
    const decks = (id: DeckGroup['id']): DeckSummary[] => groups.find((group) => group.id === id)?.decks ?? [];

    return (
      [
        ...decks('filters').filter(({ ref }) => ref.id === 'due'),
        this.last(),
        ...decks('playlists'),
        ...decks('days'),
        ...decks('filters').filter(({ ref }) => ref.id === 'austrian'),
        ...decks('levels')
      ].find((deck) => deck && deck.left > 0) ?? null
    );
  });

  /** The suggested deck is the one that was opened last. */
  readonly continues = computed(() => sameDeck(this.next()?.ref ?? null, this.started()?.ref ?? null));

  /** Days until there is something to repeat again. Null when no word was learned yet. */
  readonly daysToNext = computed(() => {
    const days = TRAINER_MODES.map((mode) =>
      this.progress.daysToNext(mode, this.index.all().filter((word) => isEligible(word, mode)))
    );
    const known = days.filter((day) => day !== null);
    return known.length > 0 ? Math.min(...known) : null;
  });

  private readonly last = computed<DeckSummary | undefined>(() => {
    const started = this.started();
    if (!started) return undefined;

    return this.groups(started.mode)
      .flatMap(({ decks }) => decks)
      .find(({ ref }) => sameDeck(ref, started.ref));
  });

  /**
   * Whether the words of a deck have arrived. Before that it may look empty or
   * unknown without being so. Only a day waits for the days of the course.
   */
  state({ kind }: DeckRef): 'loading' | 'failed' | 'ready' {
    const days = kind === 'day' ? this.answer() : [];
    if (!this.index.loaded() || days === null) return 'loading';
    return this.lexicon.failed() || days === 'failed' ? 'failed' : 'ready';
  }

  /** Asks once more for what could not be loaded. */
  retry(): void {
    if (this.answer() === 'failed') this.retries.next();
    this.lexicon.retry();
  }

  /** Remembers what is being learned, for the next visit. */
  start(ref: DeckRef, mode: TrainerMode): void {
    // Repetition comes in between: afterwards the learner goes on where they were.
    if (isDue(ref)) return;
    this.started.set({ ref, mode });
  }

  /**
   * Every deck with at least one word for the mode. Mistakes and words to repeat
   * are the exception: they are counted in the mode in which they were answered.
   */
  groups(mode: TrainerMode): DeckGroup[] {
    const t = this.locale.t().decks;

    const groups: DeckGroup[] = [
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
        id: 'levels',
        title: t.groupLevels,
        decks: this.levels().map(([level, wordIds]) =>
          this.summarise({ kind: 'level', id: level }, level, null, wordIds, mode)
        )
      },
      {
        id: 'filters',
        title: t.groupFilters,
        decks: (['due', 'all', 'nouns', 'austrian', 'hard'] as FilterDeckId[]).map((id) => {
          const own = id === 'hard' ? this.hardMode() : id === 'due' ? this.dueMode() : mode;
          return this.summarise(
            { kind: 'filter', id },
            t.filterTitles[id],
            t.filterSubtitles[id],
            this.filterWords(id, own).map((word) => word.id),
            own
          );
        })
      }
    ];

    return groups
      .map((group) => ({ ...group, decks: group.decks.filter(({ total }) => total > 0) }))
      .filter(({ decks }) => decks.length > 0);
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
          title: `${this.locale.t().unitsPage.dayPrefix} ${unit.day}`,
          topic: unit.title,
          words: this.index.resolve(unit.wordIds),
          editable: false
        };
      }
      case 'level': {
        const words = this.index.all().filter((word) => word.unit === ref.id);
        if (words.length === 0) return null;
        return { ref, title: ref.id, words, editable: false };
      }
      case 'filter': {
        const id = ref.id as FilterDeckId;
        if (!Object.hasOwn(t.filterTitles, id)) return null;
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
        // Wrong the last time — the list shrinks as the user gets them right,
        // which is the point of drilling it.
        const missed = this.progress.missed(mode)();
        return all.filter((word) => missed.has(word.id));
      }
      case 'due': {
        const due = this.progress.due(mode)();
        return all.filter((word) => due.has(word.id));
      }
    }
  }

  private modeWith(id: FilterDeckId): TrainerMode {
    return TRAINER_MODES.find((mode) => this.eligible(id, mode).length > 0) ?? 'translation';
  }

  private eligible(id: FilterDeckId, mode: TrainerMode): Word[] {
    return this.filterWords(id, mode).filter((word) => isEligible(word, mode));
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
    const count = (ids: ReadonlySet<string>): number => eligible.filter((word) => ids.has(word.id)).length;
    const knownCount = count(this.progress.known(mode)());

    return {
      ref,
      title,
      subtitle,
      mode,
      total: eligible.length,
      known: knownCount,
      due: count(this.progress.due(mode)()),
      left: eligible.length - count(this.progress.resting(mode)()),
      percent: eligible.length === 0 ? 0 : Math.round((knownCount / eligible.length) * 100),
      editable
    };
  }
}

/** The words to repeat today, from all decks together. */
export function isDue({ kind, id }: DeckRef): boolean {
  return kind === 'filter' && id === ('due' satisfies FilterDeckId);
}

/** Undefined for anything that is not a deck, for example from an older version. */
function startedDeck(raw: string): StartedDeck | undefined {
  const { ref, mode } = JSON.parse(raw) as { ref?: Partial<DeckRef>; mode?: TrainerMode };
  const kind = DECK_KINDS.find((item) => item === ref?.kind);
  const known = TRAINER_MODES.find((item) => item === mode);
  return kind && known && typeof ref?.id === 'string' ? { ref: { kind, id: ref.id }, mode: known } : undefined;
}

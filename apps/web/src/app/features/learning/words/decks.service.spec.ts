import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Lexeme, LexiconResponse, Unit } from '@o-servus/shared';

import { FILES, NO_ANSWER_YET, provideLearningData } from '../../../../testing/learning-data';
import { LocaleService } from '../../../core/i18n/locale.service';
import { DecksService } from './decks.service';
import { PlaylistsService } from './playlists.service';
import { WordsProgressService } from './words-progress.service';

const BASE: Lexeme = {
  id: '',
  kind: 'word',
  level: 'A1',
  headword: '',
  partOfSpeech: 'verb',
  translation: '',
  isAustrian: false,
  standardVariant: null,
  imageUrl: null,
  audioUrl: null,
  dayIds: [],
  examples: []
};
const TAG: Lexeme = {
  ...BASE,
  id: 'tag',
  headword: 'Tag',
  translation: 'day',
  partOfSpeech: 'noun',
  noun: { article: 'der', plural: 'die Tage', genitive: null }
};
const MILCH: Lexeme = {
  ...BASE,
  id: 'milch',
  headword: 'Milch',
  translation: 'milk',
  partOfSpeech: 'noun',
  isAustrian: true,
  noun: { article: 'die', plural: null, genitive: null }
};
const GEHEN: Lexeme = { ...BASE, id: 'gehen', headword: 'gehen', translation: 'to go', level: 'A2' };

const LEXICON: LexiconResponse = { locale: 'en', userLevel: 'A2', lexemes: [TAG, MILCH, GEHEN] };
const UNITS: Unit[] = [
  { id: 'day-1', day: 1, week: 1, title: 'Greetings', grammarSummary: [], wordIds: ['tag', 'gehen'] }
];

describe('DecksService', () => {
  let service: DecksService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(LocaleService).setLocale('en');
    service = TestBed.inject(DecksService);
    TestBed.tick();
    http.expectOne((req) => req.url === 'data/lexicon.json').flush(LEXICON);
    http.expectOne('data/units.json').flush(UNITS);
  });


  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
  });

  const group = (id: string, mode: 'translation' | 'gender' | 'plural' = 'translation') =>
    service.groups(mode).find((g) => g.id === id)!;

  it('offers playlists, days, levels and filters, and leaves out what is empty', () => {
    const ids = () => service.groups('translation').map((g) => g.id);
    const playlists = TestBed.inject(PlaylistsService);
    const id = playlists.createPlaylist('Mine');
    expect(ids()).toEqual(['days', 'levels', 'filters']);
    expect(group('filters').decks.map((d) => d.ref.id)).toEqual(['all', 'nouns', 'austrian']);

    playlists.addExistingWord(id, 'tag');
    expect(ids()).toEqual(['playlists', 'days', 'levels', 'filters']);
  });

  it('offers mistakes in the mode in which they were made', () => {
    TestBed.inject(WordsProgressService).markMissed('gender', 'tag');

    expect(group('filters').decks.at(-1)).toMatchObject({ ref: { id: 'hard' }, mode: 'gender', total: 1 });
  });

  describe('what to learn now', () => {
    const know = (...ids: string[]): void =>
      ids.forEach((id) => TestBed.inject(WordsProgressService).markKnown('translation', id));

    it('goes through own lists, days, Austrian words and levels', () => {
      const playlists = TestBed.inject(PlaylistsService);
      const id = playlists.createPlaylist('Mine');
      playlists.addExistingWord(id, 'tag');

      expect(service.next()?.ref).toEqual({ kind: 'playlist', id });
      know('tag');
      expect(service.next()?.ref).toEqual({ kind: 'day', id: '1' });
      know('gehen');
      expect(service.next()?.ref).toEqual({ kind: 'filter', id: 'austrian' });
      know('milch');
      expect(service.next()).toBeNull();
    });

    it('stays with the deck that was opened last until it is done', () => {
      service.start({ kind: 'level', id: 'A2' }, 'translation');
      expect(service.next()?.ref).toEqual({ kind: 'level', id: 'A2' });
      expect(service.continues()).toBe(true);

      know('gehen');
      expect(service.next()?.ref).toEqual({ kind: 'day', id: '1' });
      expect(service.continues()).toBe(false);
    });

    it('forgets a deck that does not exist any more', () => {
      service.start({ kind: 'playlist', id: 'gone' }, 'translation');

      expect(service.next()?.ref).toEqual({ kind: 'day', id: '1' });
      expect(service.continues()).toBe(false);
    });
  });

  describe('words to repeat', () => {
    const today = (day: number): void => {
      vi.setSystemTime(new Date(2026, 11, day, 12));
      document.dispatchEvent(new Event('visibilitychange'));
    };
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      today(1);
    });
    afterEach(() => vi.useRealTimers());

    it('come first, and afterwards the learner goes on where they were', () => {
      const progress = TestBed.inject(WordsProgressService);
      service.start({ kind: 'level', id: 'A1' }, 'translation');
      progress.markKnown('translation', 'tag');
      expect(service.next()?.ref).toEqual({ kind: 'level', id: 'A1' });

      today(2);
      expect(service.next()).toMatchObject({ ref: { kind: 'filter', id: 'due' }, title: 'Repeat', total: 1, left: 1 });
      service.start(service.next()!.ref, 'translation');
      progress.markKnown('translation', 'tag');
      expect(service.next()?.ref).toEqual({ kind: 'level', id: 'A1' });
      expect(service.continues()).toBe(true);
    });

    it('are asked in the mode in which they were learned', () => {
      TestBed.inject(WordsProgressService).markKnown('gender', 'milch');
      today(2);

      expect(service.next()).toMatchObject({ ref: { id: 'due' }, mode: 'gender', total: 1 });
      expect(service.resolve({ kind: 'filter', id: 'due' }, 'gender')?.words.map(({ id }) => id)).toEqual(['milch']);
      expect(service.resolve({ kind: 'filter', id: 'due' }, 'translation')?.words).toEqual([]);
    });

    it('are counted in every deck, and are something to do there', () => {
      const progress = TestBed.inject(WordsProgressService);
      for (const id of ['tag', 'gehen']) progress.markKnown('translation', id);
      expect(group('days').decks[0]).toMatchObject({ total: 2, known: 2, due: 0, left: 0 });

      today(2);
      expect(group('days').decks[0]).toMatchObject({ total: 2, known: 2, due: 2, left: 2 });
    });

    it('are offered again after a mistake, until the answer was right', () => {
      const progress = TestBed.inject(WordsProgressService);
      for (const id of ['tag', 'milch', 'gehen']) progress.markKnown('translation', id);
      progress.markMissed('gender', 'tag');

      expect(service.next()).toMatchObject({ ref: { id: 'due' }, mode: 'gender', total: 1 });
      progress.markKnown('gender', 'tag');
      expect(service.next()).toBeNull();
      expect(service.daysToNext()).toBe(1);
    });

    it('are counted in all modes, but only where a mode can ask them', () => {
      const progress = TestBed.inject(WordsProgressService);
      const playlists = TestBed.inject(PlaylistsService);
      const list = playlists.createPlaylist('Mine');
      const own = playlists.addOwnWord(list, { term: 'Regal', translation: 'shelf', article: 'das' });
      progress.markKnown('gender', own);
      expect(service.daysToNext()).toBe(1);

      // Without the article there is no question left.
      playlists.updateOwnWord(own, { article: null });
      expect(service.daysToNext()).toBeNull();
      progress.markKnown('plural', 'tag');
      progress.markKnown('translation', 'tag');
      progress.markKnown('translation', 'milch');
      today(2);
      expect(service.due()).toEqual([
        { mode: 'translation', count: 2 },
        { mode: 'plural', count: 1 }
      ]);
      progress.markKnown('translation', 'tag');
      progress.markKnown('translation', 'milch');
      expect(service.next()).toMatchObject({ ref: { id: 'due' }, mode: 'plural', total: 1 });
    });

    it('do not include words that are gone or above the level', () => {
      TestBed.inject(WordsProgressService).markKnown('translation', 'removed');
      expect(service.daysToNext()).toBeNull();
      today(2);

      expect(group('filters').decks.map(({ ref }) => ref.id)).not.toContain('due');
    });

    it('say when the next one comes, in any mode', () => {
      const progress = TestBed.inject(WordsProgressService);
      progress.markKnown('translation', 'tag');
      today(2);
      progress.markKnown('translation', 'tag');
      expect(service.daysToNext()).toBe(3);
      progress.markKnown('gender', 'milch');
      expect(service.daysToNext()).toBe(1);
    });
  });

  it('summarises a day deck with progress for the mode', () => {
    TestBed.inject(WordsProgressService).markKnown('translation', 'tag');

    const [day] = group('days').decks;

    expect(day.ref).toEqual({ kind: 'day', id: '1' });
    expect(day.total).toBe(2);
    expect(day.known).toBe(1);
    expect(day.percent).toBe(50);
  });

  it('narrows counts to words eligible for the mode', () => {
    const plural = group('levels', 'plural').decks.find((d) => d.ref.id === 'A1');
    const gender = group('levels', 'gender').decks.find((d) => d.ref.id === 'A1');

    expect(plural?.total).toBe(1);
    expect(gender?.total).toBe(2);
  });

  it('sorts level decks from lowest to highest', () => {
    expect(group('levels').decks.map((d) => d.ref.id)).toEqual(['A1', 'A2']);
  });

  it('lists a created playlist as an editable deck', () => {
    const playlists = TestBed.inject(PlaylistsService);
    const id = playlists.createPlaylist('Mine');
    playlists.addExistingWord(id, 'tag');

    const [deck] = group('playlists').decks;

    expect(deck).toMatchObject({ title: 'Mine', total: 1, editable: true });
  });

  it('builds the hard deck from missed words that are not yet known', () => {
    const progress = TestBed.inject(WordsProgressService);
    progress.markMissed('translation', 'tag');
    progress.markMissed('translation', 'gehen');
    progress.markKnown('translation', 'gehen');

    const hard = service.resolve({ kind: 'filter', id: 'hard' }, 'translation');

    expect(hard?.words.map((w) => w.id)).toEqual(['tag']);
  });

  it('resolves the nouns and austrian filters', () => {
    expect(service.resolve({ kind: 'filter', id: 'nouns' }, 'translation')?.words.length).toBe(2);
    expect(
      service.resolve({ kind: 'filter', id: 'austrian' }, 'translation')?.words.map((w) => w.id)
    ).toEqual(['milch']);
  });

  it('resolves day, level and playlist decks and returns null for missing ones', () => {
    const playlists = TestBed.inject(PlaylistsService);
    const listId = playlists.createPlaylist('Mine');

    expect(service.resolve({ kind: 'day', id: '1' }, 'translation')?.words.length).toBe(2);
    expect(service.resolve({ kind: 'level', id: 'A2' }, 'translation')?.words[0].id).toBe('gehen');
    expect(service.resolve({ kind: 'playlist', id: listId }, 'translation')?.editable).toBe(true);

    expect(service.resolve({ kind: 'day', id: '99' }, 'translation')).toBeNull();
    expect(service.resolve({ kind: 'level', id: 'C1' }, 'translation')).toBeNull();
    expect(service.resolve({ kind: 'playlist', id: 'nope' }, 'translation')).toBeNull();
    expect(service.resolve({ kind: 'filter', id: 'nope' }, 'translation')).toBeNull();
  });
});

describe('DecksService and what the browser kept', () => {
  const next = (stored: string): unknown => {
    localStorage.clear();
    localStorage.setItem('o-servus-current-deck', stored);
    TestBed.configureTestingModule({ providers: [provideLearningData()] });
    TestBed.inject(LocaleService).setLocale('en');
    const service = TestBed.inject(DecksService);
    TestBed.tick();
    return [service.next()?.ref.kind, service.continues()];
  };

  it('continues after a reload', () => {
    expect(next('{"ref":{"kind":"level","id":"A1"},"mode":"plural"}')).toEqual(['level', true]);
  });

  it.each([
    'null',
    '{}',
    'no JSON',
    '{"ref":{"kind":"book","id":"1"},"mode":"plural"}',
    '{"ref":{"kind":"level"},"mode":"plural"}',
    '{"ref":{"kind":"level","id":"A1"},"mode":"dative"}'
  ])(
    'is not confused by %s',
    (stored) => {
      expect(next(stored)).toEqual(['day', false]);
    }
  );
});

describe('DecksService and a bad connection', () => {
  const create = (files: Record<string, unknown>): DecksService => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideLearningData(files)] });
    const service = TestBed.inject(DecksService);
    TestBed.tick();
    return service;
  };

  it('waits with a suggestion for the days, and with an own list for nothing but the lexicon', () => {
    const service = create({ 'data/units.json': NO_ANSWER_YET });

    expect(service.ready()).toBe(false);
    expect(service.state({ kind: 'day', id: '1' })).toBe('loading');
    expect(service.state({ kind: 'playlist', id: 'pl-1' })).toBe('ready');
  });

  it('asks again for what failed', () => {
    let online = false;
    const answer = (file: string) => () => (online ? FILES[file] : undefined);
    const service = create({
      'data/units.json': answer('data/units.json'),
      'data/lexicon.json': answer('data/lexicon.json')
    });
    expect(service.state({ kind: 'day', id: '1' })).toBe('failed');

    online = true;
    service.retry();
    expect(service.state({ kind: 'day', id: '1' })).toBe('ready');
    expect(service.next()?.ref).toEqual({ kind: 'day', id: '1' });
  });

  it('does not know a deck by the name of a method', () => {
    const service = create({});

    expect(service.resolve({ kind: 'filter', id: 'constructor' }, 'translation')).toBeNull();
  });
});

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Lexeme, LexiconResponse } from '@o-servus/shared';

import { LocaleService } from '../../../core/i18n/locale.service';
import { PlaylistsService } from './playlists.service';
import { WordIndexService } from './word-index.service';

const TAG: Lexeme = {
  id: 'lx-tag',
  kind: 'word',
  level: 'A1',
  headword: 'Tag',
  partOfSpeech: 'noun',
  translation: 'day',
  isAustrian: false,
  standardVariant: null,
  imageUrl: null,
  audioUrl: null,
  dayIds: [],
  noun: { article: 'der', plural: 'die Tage', genitive: null },
  examples: [{ id: 'e1', text: 'Guten Tag!', translation: 'Good day!', audioUrl: null }]
};
const GEHEN: Lexeme = {
  ...TAG,
  id: 'lx-gehen',
  headword: 'gehen',
  partOfSpeech: 'verb',
  translation: 'to go',
  noun: undefined,
  examples: []
};
const FUTURE: Lexeme = { ...GEHEN, id: 'lx-future', level: 'B2' };

const RESPONSE: LexiconResponse = { locale: 'en', userLevel: 'A2', lexemes: [TAG, GEHEN, FUTURE] };

describe('WordIndexService', () => {
  let service: WordIndexService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(LocaleService).setLocale('en');
    service = TestBed.inject(WordIndexService);
    TestBed.tick();
    http.expectOne((req) => req.url === 'data/lexicon.json').flush(RESPONSE);
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
  });

  it('flattens unlocked lexemes into trainer words and hides locked levels', () => {
    expect(service.all().map((w) => w.id)).toEqual(['lx-tag', 'lx-gehen']);
    expect(service.loaded()).toBe(true);
  });

  it('maps noun forms and the first example', () => {
    const tag = service.byId().get('lx-tag');

    expect(tag).toMatchObject({
      term: 'Tag',
      gender: 'der',
      plural: 'die Tage',
      example: 'Guten Tag!',
      exampleTranslation: 'Good day!',
      unit: 'A1'
    });
  });

  it('leaves noun fields null for non-nouns', () => {
    expect(service.byId().get('lx-gehen')).toMatchObject({
      gender: null,
      plural: null,
      example: null
    });
  });

  it('includes complete own words and skips incomplete rows', () => {
    const playlists = TestBed.inject(PlaylistsService);
    const listId = playlists.createPlaylist('Mine');
    playlists.addOwnWord(listId, { term: 'Ausrede', translation: 'excuse', article: 'die' });
    playlists.addOwnWord(listId, { term: 'half' });

    const terms = service.all().map((w) => w.term);

    expect(terms).toContain('Ausrede');
    expect(terms).not.toContain('half');
  });

  it('resolves ids in order and drops unknown ones', () => {
    expect(service.resolve(['lx-gehen', 'nope', 'lx-tag']).map((w) => w.id)).toEqual([
      'lx-gehen',
      'lx-tag'
    ]);
  });
});

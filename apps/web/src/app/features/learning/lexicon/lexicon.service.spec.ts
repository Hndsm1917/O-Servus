import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { Lexeme, LexiconResponse } from '@o-servus/shared';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LexiconService } from './lexicon.service';
import { UserLevelService } from './user-level.service';

function lexeme(id: string, level: Lexeme['level'], kind: Lexeme['kind'] = 'word'): Lexeme {
  return {
    id,
    kind,
    level,
    headword: id,
    partOfSpeech: null,
    translation: `t-${id}`,
    isAustrian: false,
    standardVariant: null,
    imageUrl: null,
    audioUrl: null,
    dayIds: [],
    examples: []
  };
}

const RESPONSE: LexiconResponse = {
  locale: 'en',
  userLevel: 'A2',
  lexemes: [
    lexeme('a1-word', 'A1'),
    lexeme('a2-word', 'A2'),
    lexeme('a2-phrase', 'A2', 'phrase'),
    lexeme('b1-word', 'B1')
  ]
};

describe('LexiconService', () => {
  let http: HttpTestingController;
  let service: LexiconService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(LocaleService).setLocale('en');
    service = TestBed.inject(LexiconService);
    TestBed.tick();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
    document.documentElement.removeAttribute('lang');
  });

  const flush = (): void => {
    http.expectOne((req) => req.url === 'data/lexicon.json').flush(RESPONSE);
  };

  it('is not loaded until the response arrives', () => {
    expect(service.loaded()).toBe(false);
    expect(service.all()).toEqual([]);

    flush();

    expect(service.loaded()).toBe(true);
    expect(service.all().length).toBe(4);
  });

  it('requests the lexicon for the interface locale', () => {
    const req = http.expectOne((r) => r.url === 'data/lexicon.json');

    expect(req.request.params.get('locale')).toBe('en');
    req.flush(RESPONSE);
  });

  it('exposes only levels up to the learner level as unlocked', () => {
    flush();

    expect(service.unlocked().map((l) => l.id)).toEqual(['a1-word', 'a2-word', 'a2-phrase']);
  });

  it('widens the unlocked set when the learner level rises', () => {
    flush();

    TestBed.inject(UserLevelService).setLevel('B1');

    expect(service.unlocked().length).toBe(4);
  });

  it('splits unlocked lexemes into words and phrases', () => {
    flush();

    expect(service.words().map((l) => l.id)).toEqual(['a1-word', 'a2-word']);
    expect(service.phrases().map((l) => l.id)).toEqual(['a2-phrase']);
  });

  it('counts per level including locked ones', () => {
    flush();

    expect(service.countsByLevel().get('A2')).toBe(2);
    expect(service.countsByLevel().get('B1')).toBe(1);
  });

  it('finds a lexeme by id, including locked ones', () => {
    flush();

    expect(service.find('b1-word')?.level).toBe('B1');
    expect(service.find('missing')).toBeUndefined();
  });

  it('refetches when the locale changes', () => {
    flush();

    TestBed.inject(LocaleService).setLocale('de');
    TestBed.tick();

    const req = http.expectOne((r) => r.url === 'data/lexicon.json');
    expect(req.request.params.get('locale')).toBe('de');
    req.flush(RESPONSE);
  });
});

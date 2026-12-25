import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { LexiconResponse } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { FILES, NO_ANSWER_YET, provideLearningData } from '../../../../../testing/learning-data';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { DecksService } from '../../words/decks.service';
import { PlaylistsService } from '../../words/playlists.service';
import { WordsProgressService } from '../../words/words-progress.service';
import { TodayPage } from './today-page';

describe('TodayPage', () => {
  let fixture: ComponentFixture<TodayPage>;
  let host: HTMLElement;

  const setUp = (files: Record<string, unknown> = {}): void => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData(files)] });
  };
  afterEach(() => vi.useRealTimers());

  const open = async (): Promise<void> => {
    fixture = TestBed.createComponent(TodayPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  };
  const start = (): HTMLAnchorElement | null => host.querySelector('.today__start');
  const know = (...ids: string[]): void =>
    ids.forEach((id) => TestBed.inject(WordsProgressService).markKnown('translation', id));

  it('should offer one deck and keep the others folded', async () => {
    setUp();
    await open();

    expect(host.querySelectorAll('.btn')).toHaveLength(1);
    expect(host.querySelector('.today__deck')?.textContent).toBe('Day 1');
    expect(start()?.textContent?.trim()).toBe('Start');
    expect(start()?.getAttribute('href')).toBe('/learning/train/day/1');
    expect(host.querySelector('details')?.open).toBe(false);
    // The topic of a day is a text of the course.
    expect(host.querySelector('.today__next .page__lead')?.getAttribute('lang')).toBe('en');
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should continue with the deck that was opened last, in its mode', async () => {
    setUp();
    TestBed.inject(DecksService).start({ kind: 'level', id: 'A1' }, 'gender');
    await open();

    expect(host.querySelector('.today__deck')?.textContent).toBe('A1');
    expect(start()?.textContent?.trim()).toBe('Continue');
    expect(start()?.getAttribute('href')).toBe('/learning/train/level/A1?mode=gender');
    // The same deck has other numbers below, in the list for translation.
    expect(host.querySelector('.progress__head')?.textContent).toContain('Words whose gender you know:');
  });

  it('should open the mistakes in the mode in which they were made', async () => {
    setUp();
    TestBed.inject(WordsProgressService).markMissed('plural', 'tram');
    await open();

    const links = [...host.querySelectorAll('.deck')].map((link) => link.getAttribute('href'));
    expect(links).toContain('/learning/train/filter/hard?mode=plural');
    expect(links).toContain('/learning/train/level/A1');
  });

  it('should end the day when nothing is left, and say when the words come back', async () => {
    setUp();
    know('tram', 'bag');
    await open();

    expect(start()).toBeNull();
    expect(host.querySelector('.notice--success a')?.getAttribute('href')).toBe('/learning/words/lists');
    const text = host.querySelector('.notice--success')?.textContent?.replace(/\s+/g, ' ');
    expect(text).toContain('Done for today. The next words come back tomorrow.');
    TestBed.inject(LocaleService).setLocale('de');
    await fixture.whenStable();
    expect(host.querySelector('.notice--success')?.textContent).toContain('Die nächsten Wörter kommen morgen wieder.');
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should bring the words back on the next day, before anything new', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 1, 12) });
    setUp();
    know('tram');
    TestBed.inject(WordsProgressService).markKnown('gender', 'tram');
    TestBed.inject(WordsProgressService).markKnown('gender', 'bag');
    await open();
    expect(host.querySelector('.today__deck')?.textContent).toBe('Day 1');

    // The page stayed open overnight.
    vi.setSystemTime(new Date(2026, 11, 2, 7));
    document.dispatchEvent(new Event('visibilitychange'));
    await fixture.whenStable();
    expect(host.querySelector('.today__deck')?.textContent).toBe('Repeat');
    const line = [...host.querySelectorAll('.progress__head span')].map((part) => part.textContent);
    expect(line).toEqual(['To repeat today:', '3']);
    expect([...host.querySelectorAll('.today__modes li')].map((mode) => mode.textContent)).toEqual([
      'Translation: 1',
      'Gender: 2'
    ]);
    // Known or not says nothing here, so there is no bar.
    expect(host.querySelector('.today__next progress')).toBeNull();
    expect(start()?.getAttribute('href')).toBe('/learning/train/filter/due');
    const counts = [...host.querySelectorAll('.deck__count')].map((deck) => deck.textContent?.replace(/\s+/g, ' ').trim());
    expect(counts).toContain('2 words · 1 known · 1 to repeat');
    // The words to repeat themselves: everything in that deck is one.
    expect(counts).toContain('1 word');
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should keep the own lists going when the lexicon cannot be loaded', async () => {
    setUp({ 'data/lexicon.json': undefined, 'data/units.json': undefined });
    TestBed.inject(PlaylistsService).addList('Mine', [
      { term: 'Rucksack', article: 'der', plural: null, translation: 'backpack' }
    ]);
    await open();

    expect(host.querySelector('.notice--warning')?.textContent).toContain('could not be loaded');
    expect(host.querySelector('.today__deck')?.textContent).toBe('Mine');
    expect(host.querySelector('.course-empty')).toBeNull();
  });

  it('should ask again for what is missing when the page is opened again', async () => {
    let online = false;
    const answer = (file: string) => () => (online ? FILES[file] : undefined);
    setUp({ 'data/lexicon.json': answer('data/lexicon.json'), 'data/units.json': answer('data/units.json') });
    await open();
    expect(host.querySelector('.notice--warning')).not.toBeNull();

    online = true;
    await open();
    expect(host.querySelector('.notice--warning')).toBeNull();
    expect(host.querySelector('.today__deck')?.textContent).toBe('Day 1');
  });

  it('should say so when there is nothing for the level yet', async () => {
    const b1 = (FILES['data/lexicon.json'] as LexiconResponse).lexemes.map((lexeme) => ({ ...lexeme, level: 'B1' }));
    setUp({ 'data/lexicon.json': { locale: 'en', userLevel: 'A2', lexemes: b1 } });
    await open();

    expect(host.querySelector('.page__empty')?.textContent).toContain('Nothing here for this level yet.');
    expect(host.querySelector('.page__empty a')?.getAttribute('href')).toBe('/learning/profile');
  });

  it('should not promise anything while the words are on their way', () => {
    setUp({ 'data/lexicon.json': NO_ANSWER_YET });
    fixture = TestBed.createComponent(TodayPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();

    expect(host.textContent).toContain('Loading');
    expect(host.querySelector('.btn, .notice, details')).toBeNull();
  });
});

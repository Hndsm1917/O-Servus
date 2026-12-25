import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { NO_ANSWER_YET, provideLearningData } from '../../../../../testing/learning-data';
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
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should continue with the deck that was opened last, in its mode', async () => {
    setUp();
    TestBed.inject(DecksService).start({ kind: 'level', id: 'A1' }, 'gender');
    await open();

    expect(host.querySelector('.today__deck')?.textContent).toBe('A1');
    expect(start()?.textContent?.trim()).toBe('Continue');
    expect(start()?.getAttribute('href')).toBe('/learning/train/level/A1?mode=gender');
  });

  it('should open the mistakes in the mode in which they were made', async () => {
    setUp();
    TestBed.inject(WordsProgressService).markMissed('plural', 'tram');
    await open();

    const links = [...host.querySelectorAll('.deck')].map((link) => link.getAttribute('href'));
    expect(links).toContain('/learning/train/filter/hard?mode=plural');
    expect(links).toContain('/learning/train/level/A1');
  });

  it('should say so when every word is known, and open the other decks', async () => {
    setUp();
    know('tram', 'bag');
    await open();

    expect(start()).toBeNull();
    expect(host.querySelector('.notice--success a')?.getAttribute('href')).toBe('/learning/words/lists');
    expect(host.querySelector('details')?.open).toBe(true);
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

  it('should not promise anything while the words are on their way', () => {
    setUp({ 'data/lexicon.json': NO_ANSWER_YET });
    fixture = TestBed.createComponent(TodayPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();

    expect(host.textContent).toContain('Loading');
    expect(host.querySelector('.btn, .notice, details')).toBeNull();
  });
});

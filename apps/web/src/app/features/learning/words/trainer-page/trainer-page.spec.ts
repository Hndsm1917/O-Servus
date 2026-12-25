import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { Word } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { NO_ANSWER_YET, provideLearningData } from '../../../../../testing/learning-data';
import { routes } from '../../../../app.routes';
import { DecksService } from '../decks.service';
import { PlaylistsService } from '../playlists.service';
import { WordsProgressService } from '../words-progress.service';

describe('TrainerPage', () => {
  let fixture: RouterTestingHarness['fixture'];
  let host: HTMLElement;

  const open = async (deck: string): Promise<void> => {
    ({ fixture } = await RouterTestingHarness.create(`/learning/train/${deck}`));
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  };
  const url = (): string => TestBed.inject(Router).url;

  const press = async (text: string): Promise<void> => {
    [...host.querySelectorAll('button')]
      .find((button) => button.textContent?.trim().startsWith(text))
      ?.click();
    await fixture.whenStable();
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData()] });
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    await open('day/1');
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should be a screen without the menu, with one way out', async () => {
    await open('day/1');

    // Only an own list can be edited.
    expect(host.querySelector('header button')).toBeNull();

    expect(host.querySelector('app-aside')).toBeNull();
    expect(host.querySelector('main')?.id).toBe('main-content');
    expect(host.querySelector('header a')?.getAttribute('href')).toBe('/learning');
    expect([...host.querySelectorAll('footer a')].map((link) => link.getAttribute('href'))).toEqual([
      '/impressum',
      '/datenschutz'
    ]);
  });

  it('should be what the first page continues with', async () => {
    await open('level/A1');
    await press('Gender');

    const decks = TestBed.inject(DecksService);
    expect(decks.next()?.ref).toEqual({ kind: 'level', id: 'A1' });
    expect(decks.next()?.mode).toBe('gender');
    expect(decks.continues()).toBe(true);
  });

  it('should keep the mode in the address, and take it from there', async () => {
    await open('level/A1');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate');
    const active = (): string | undefined => host.querySelector('.toggle--active')?.textContent?.trim();
    host.querySelectorAll<HTMLElement>('.toggle')[2].focus();
    await press('Plural');
    expect(url()).toBe('/learning/train/level/A1?mode=plural');
    // One entry in the history, no jump to the top, and the focus stays on the button.
    expect(navigate.mock.lastCall?.[1]).toMatchObject({ replaceUrl: true, scroll: 'manual' });
    expect(document.activeElement?.textContent?.trim()).toBe('Plural');

    await press('Translation');
    expect(url()).toBe('/learning/train/level/A1');

    // The router keeps the component when only the deck changes, as on the way back.
    await router.navigateByUrl('/learning/train/day/1?mode=gender');
    await fixture.whenStable();
    expect(host.querySelector('h1')?.textContent).toContain('Day 1');
    expect(active()).toBe('Gender');
  });

  it.each(['level/C2', 'day/99', 'playlist/gone', 'filter/nope', 'nonsense/1'])(
    'should say that %s is not here, and not remember it',
    async (deck) => {
      await open(deck);

      expect(host.querySelector('h1')?.textContent).toBe('These words are not here any more.');
      expect(host.querySelector('main a')?.getAttribute('href')).toBe('/learning/words');
      expect(localStorage.getItem('o-servus-current-deck')).toBeNull();
    }
  );

  it.each([
    ['level/A1', 'data/lexicon.json'],
    ['filter/austrian', 'data/lexicon.json'],
    ['day/1', 'data/lexicon.json'],
    ['day/1', 'data/units.json']
  ])('should say of %s that it could not be loaded without %s', async (deck, file) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData({ [file]: undefined })] });
    await open(deck);

    expect(host.querySelector('.notice--warning')?.textContent).toContain('could not be loaded');
    expect(host.querySelector('app-words-trainer')).toBeNull();
    expect(localStorage.getItem('o-servus-current-deck')).toBeNull();
  });

  it('should open an own list while the days are on their way', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideLearningData({ 'data/units.json': NO_ANSWER_YET })]
    });
    const lists = TestBed.inject(PlaylistsService);
    lists.addList('Mine', [
      {
        term: 'Rucksack', article: 'der', plural: null, translation: 'backpack',
        example: null, exampleTranslation: null, isAustrian: false
      }
    ]);
    const harness = await RouterTestingHarness.create(`/learning/train/playlist/${lists.playlists()[0].id}`);
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('.trainer__term')?.textContent).toContain('Rucksack');
  });

  describe('with words to repeat', () => {
    const today = async (day: number): Promise<void> => {
      vi.setSystemTime(new Date(2026, 11, day, 12));
      document.dispatchEvent(new Event('visibilitychange'));
      await fixture?.whenStable();
    };
    beforeEach(async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      await today(1);
      TestBed.inject(WordsProgressService).markKnown('gender', 'tram');
      await today(2);
    });
    afterEach(() => vi.useRealTimers());

    it('should keep the card until its result was seen, and ask a mistake again', async () => {
      const progress = TestBed.inject(WordsProgressService);
      await open('filter/due?mode=gender');
      await press('das');
      expect(host.querySelector('.trainer__result .notice--danger')).not.toBeNull();

      await press('Next');
      expect(host.querySelector('.trainer__term')?.textContent).toContain('Straßenbahn');
      await press('die');
      expect(host.querySelector('.trainer__result .notice--success')).not.toBeNull();

      await press('Next');
      expect(document.activeElement).toBe(host.querySelector('.trainer__done'));
      expect(progress.daysToNext('gender', [{ id: 'tram' } as Word])).toBe(1);
      expect(localStorage.getItem('o-servus-current-deck')).toBeNull();
    });

    it('should go on when the finished session is looked at on the next day', async () => {
      await open('filter/due?mode=gender');
      await press('die');
      await press('Next');
      expect(host.querySelector('.trainer__done')?.textContent).toContain('in 3 days');

      await today(4);
      expect(host.querySelector('.trainer__done')).toBeNull();
      expect(host.querySelector('.trainer__note')?.textContent).toBe('Nothing to repeat in this mode today.');
      await today(5);
      expect(host.querySelector('.trainer__term')?.textContent).toContain('Straßenbahn');
    });

    it('should show the result of the answer with which a new day begins', async () => {
      await open('filter/due?mode=gender');
      // Nobody left the page, so the answer is the first to notice the date.
      vi.setSystemTime(new Date(2026, 11, 3, 12));
      await press('die');

      expect(host.querySelector('.trainer__result .notice--success')).not.toBeNull();
      expect(document.activeElement?.textContent?.trim()).toBe('Next');
    });

    describe('answered wrong', () => {
      const asksForTram = (): boolean => !!host.querySelector('.trainer__term')?.textContent?.includes('Straßenbahn');

      it('should still ask after a reload, until the answer was right', async () => {
        await open('filter/due?mode=gender');
        await press('das');
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData()] });
        await open('filter/due?mode=gender');
        expect(asksForTram()).toBe(true);

        await press('die');
        await press('Next');
        expect(host.querySelector('.trainer__done')?.textContent).toContain('tomorrow');
      });

      it('should still ask after the mode was switched to and fro', async () => {
        await open('filter/due?mode=gender');
        await press('das');
        await press('Plural');
        expect(host.querySelector('.trainer__note')?.textContent).toBe('Nothing to repeat in this mode today.');
        await press('Gender');
        expect(asksForTram()).toBe(true);
      });

      it('should still ask when that answer was the first of a new day', async () => {
        await open('filter/due?mode=gender');
        vi.setSystemTime(new Date(2026, 11, 3, 12));
        await press('das');
        expect(host.querySelector('.trainer__result .notice--danger')).not.toBeNull();

        await press('Next');
        expect(asksForTram()).toBe(true);
      });
    });

    it('should not lose the focus when nothing is left on the day that began meanwhile', async () => {
      await open('filter/due?mode=gender');
      vi.setSystemTime(new Date(2026, 11, 3, 12));
      await press('die');
      await press('Next');

      expect(document.activeElement?.textContent).toBe('Nothing to repeat in this mode today.');
    });

    it('should make only the words of this deck new again', async () => {
      const progress = TestBed.inject(WordsProgressService);
      progress.markKnown('gender', 'elsewhere');
      await open('filter/due?mode=gender');
      await press('die');
      await press('Next');
      await press('Reset the progress of these words');

      expect([...progress.known('gender')()]).toEqual(['elsewhere']);
      expect(host.querySelector('.trainer__term')?.textContent).toContain('Straßenbahn');
    });
  });

  it('should say that no mistakes are left, instead of blaming the mode', async () => {
    await open('filter/hard?mode=gender');

    expect(host.querySelector('.trainer__note')?.textContent).toBe('No mistakes left in this mode.');
  });

  it('should not call a deck gone while the words are on their way', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideLearningData({ 'data/lexicon.json': NO_ANSWER_YET })]
    });
    const harness = await RouterTestingHarness.create('/learning/train/level/A1');
    harness.detectChanges();

    expect((harness.fixture.nativeElement as HTMLElement).querySelector('main')?.textContent).toContain('Loading');
  });

  it('should keep the card of a hard word until its result was seen, and end with the message', async () => {
    const progress = TestBed.inject(WordsProgressService);
    progress.markMissed('gender', 'tram');
    await open('filter/hard?mode=gender');
    await press('die');

    expect(progress.known('gender')().has('tram')).toBe(true);
    expect(host.querySelector('.trainer__result .notice--success')).not.toBeNull();

    await press('Next');
    expect(document.activeElement).toBe(host.querySelector('.trainer__done'));
  });

  it('should ask anew when the mode is switched after an answer', async () => {
    await open('day/1');
    await press('Show translation');
    await press('Gender');
    expect(host.querySelector('.trainer__result')?.textContent?.trim()).toBe('');
    expect(host.querySelectorAll('.trainer__gender')).toHaveLength(3);
  });

  it('should walk through a gender question without losing focus', async () => {
    await open('day/1?mode=gender');
    await press('der');

    // Neither of the two words is masculine.
    expect(host.querySelector('.trainer__result .notice--danger')).not.toBeNull();
    expect(document.activeElement?.textContent?.trim()).toBe('Next');

    await press('Next');
    expect(host.querySelector('.trainer__result .notice')).toBeNull();
    expect(document.activeElement?.textContent?.trim()).toBe('der');
  });

  it('should ask for a plural instead of disabling the button', async () => {
    await open('day/1?mode=plural');
    await press('Check');

    expect(host.querySelector('.trainer__result .notice--warning')).not.toBeNull();

    await press('ä');
    expect(host.querySelector('.trainer__result .notice')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('.trainer__plural input'));
  });

  it('should ask again on every press, so that a screen reader hears it again', async () => {
    await open('day/1?mode=plural');
    await press('Check');
    const first = host.querySelector('.trainer__result .notice');
    await press('Check');

    expect(host.querySelector('.trainer__result .notice')).not.toBeNull();
    expect(host.querySelector('.trainer__result .notice')).not.toBe(first);
  });

  it('should end on the message, not on the button that wipes the progress', async () => {
    await open('day/1');
    await press('Show translation');
    await press('Knew it');
    await press('Show translation');
    await press('Knew it');

    const progress = TestBed.inject(WordsProgressService);
    expect(document.activeElement).toBe(host.querySelector('.trainer__done'));
    // First the way on, then what wipes the progress.
    expect([...host.querySelectorAll('.trainer__card .btn')].map((item) => item.textContent?.trim())).toEqual([
      'Back to Today',
      'Reset the progress of these words'
    ]);
    expect(document.activeElement?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
      'All done here for today. The next words come back tomorrow.'
    );
    expect([...progress.known('translation')()].sort()).toEqual(['bag', 'tram']);
    expect(progress.missed('translation')().size).toBe(0);
  });

  it('should keep a word that was not known for later', async () => {
    await open('day/1');
    await press('Show translation');
    await press('Didn');

    const progress = TestBed.inject(WordsProgressService);
    expect(progress.known('translation')().size).toBe(0);
    expect(progress.missed('translation')().size).toBe(1);
  });

  it('should say when the answers are not saved', async () => {
    await open('day/1?mode=gender');
    expect(host.querySelector('.notice--danger')).toBeNull();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    await press('der');
    setItem.mockRestore();
    expect(host.querySelector('app-save-status')?.textContent).toContain('Your last changes are not saved.');

    await press('Next');
    await press('der');
    expect(host.querySelector('app-save-status')?.textContent?.trim()).toBe('');
  });

  it('should say when a change of the list is not saved', async () => {
    const lists = TestBed.inject(PlaylistsService);
    const id = lists.createPlaylist('Mine');
    lists.addExistingWord(id, 'tram');
    await open(`playlist/${id}`);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    lists.addExistingWord(id, 'bag');
    setItem.mockRestore();
    await fixture.whenStable();

    expect(host.querySelector('app-save-status')?.textContent).toContain('Your last changes are not saved.');
  });

  it('should count a right article as known and a wrong one as missed', async () => {
    await open('day/1?mode=gender');
    const isTram = () => host.querySelector('.trainer__term')?.textContent?.includes('Straßenbahn');
    const progress = TestBed.inject(WordsProgressService);

    await press(isTram() ? 'die' : 'das');
    expect(host.querySelector('.trainer__result .notice--success')).not.toBeNull();
    expect(progress.known('gender')().size).toBe(1);
    expect(progress.missed('gender')().size).toBe(0);

    await press('Next');
    await press('der');
    expect(progress.known('gender')().size).toBe(1);
    expect(progress.missed('gender')().size).toBe(1);
    expect(host.querySelector('app-words-trainer')?.textContent).toContain('Score: 1 / 2');
  });

  it('should take one step per press of Enter, however long it is held', async () => {
    await open('day/1');
    const button = host.querySelector('.trainer__card button')!;
    const enter = (repeat: boolean) => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, cancelable: true });
      button.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(enter(false)).toBe(false);
    expect(enter(true)).toBe(true);
  });

  it('should go on training after the list was edited, and leave when it was deleted', async () => {
    stubDialog();
    const lists = TestBed.inject(PlaylistsService);
    const id = lists.createPlaylist('Mine');
    lists.addExistingWord(id, 'tram');
    await open(`playlist/${id}`);

    await press('Edit');
    // Outside the surface the drawer has the wrong size and colours.
    expect(host.querySelector('dialog')?.closest('[data-surface=learning]')).not.toBeNull();
    await press('Close');
    expect(host.querySelector('dialog')).toBeNull();
    expect(url()).toBe(`/learning/train/playlist/${id}`);

    await press('Edit');
    await press('Delete playlist');
    await fixture.whenStable();
    expect(url()).toBe('/learning');
  });

  describe('with a list that another tab changes', () => {
    const plural = (): HTMLInputElement => host.querySelector('.trainer__plural input')!;
    const term = (): string => host.querySelector('.trainer__term')?.textContent?.trim().split(' ').pop() ?? '';
    /** Another tab: its own service, and the event the browser sends to all the others. */
    async function elsewhere(change: (lists: PlaylistsService) => void): Promise<void> {
      change(new PlaylistsService());
      window.dispatchEvent(new StorageEvent('storage', { key: 'o-servus-playlists' }));
      await fixture.whenStable();
    }

    beforeEach(async () => {
      const lists = TestBed.inject(PlaylistsService);
      const nouns = ['Tag', 'Weg', 'Berg', 'Tisch'].map((word) => ({
        term: word, translation: word.toUpperCase(), article: 'der' as const, plural: `die ${word}e`,
        example: null, exampleTranslation: null, isAustrian: false
      }));
      lists.addList('Nouns', nouns);
      lists.createPlaylist('Other');
      await open(`playlist/${lists.playlists()[0].id}?mode=plural`);
    });

    it('should keep the card and what is typed, and show the newest text of the word', async () => {
      const word = term();
      plural().value = 'die Ta';
      plural().dispatchEvent(new Event('input'));
      await elsewhere((lists) => {
        lists.renamePlaylist(lists.playlists()[1].id, 'Renamed');
        lists.updateOwnWord(lists.ownWords().find((own) => own.term === word)!.id, { translation: 'corrected' });
      });
      expect(term()).toBe(word);
      expect(plural().value).toBe('die Ta');

      await press('Check');
      expect(host.querySelector('.trainer__result [dir=auto]')?.textContent).toBe('corrected');
    });

    it('should go on to another word when this one is gone', async () => {
      const word = term();
      await elsewhere((lists) =>
        lists.removeWord(lists.playlists()[0].id, lists.ownWords().find((own) => own.term === word)!.id)
      );
      expect(term()).not.toBe(word);
      expect(['Tag', 'Weg', 'Berg', 'Tisch']).toContain(term());
    });

    it('should not become the deck to continue with because of it', async () => {
      const decks = TestBed.inject(DecksService);
      decks.start({ kind: 'level', id: 'A1' }, 'translation');
      await elsewhere((lists) => lists.renamePlaylist(lists.playlists()[0].id, 'Renamed'));

      expect(host.querySelector('h1')?.textContent).toContain('Renamed');
      expect(decks.next()?.ref).toEqual({ kind: 'level', id: 'A1' });
    });

    it('should let the open editor say that its list is gone', async () => {
      await press('Edit');
      await elsewhere((lists) => lists.deletePlaylist(lists.playlists()[0].id));

      expect(host.querySelector('dialog')).not.toBeNull();
      await press('Close');
      await fixture.whenStable();
      expect(url()).toBe('/learning');
    });
  });
});

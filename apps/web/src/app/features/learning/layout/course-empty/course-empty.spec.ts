import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { NO_ANSWER_YET, provideLearningData } from '../../../../../testing/learning-data';
import { routes } from '../../../../app.routes';
import { LocaleService } from '../../../../core/i18n/locale.service';
import { PlaylistsService } from '../../words/playlists.service';

/** The files as they are while the course is being rebuilt. */
const EMPTY = {
  'data/lexicon.json': { locale: 'en', userLevel: 'A2', lexemes: [] },
  'data/units.json': [],
  'data/roadmap.json': { note: '', levels: [] }
};

describe('CourseEmpty', () => {
  const open = async (url: string): Promise<{ host: HTMLElement; settle: () => Promise<unknown> }> => {
    const { fixture } = await RouterTestingHarness.create(url);
    await fixture.whenStable();
    return { host: fixture.nativeElement as HTMLElement, settle: () => fixture.whenStable() };
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData(EMPTY)] });
    TestBed.inject(LocaleService).setLocale('en');
  });

  it.each(['lexicon', 'trainer', 'units', 'roadmap'])(
    'should explain the empty page /learning/%s and lead to the word lists',
    async (page) => {
      const { host } = await open(`/learning/${page}`);

      expect(host.querySelectorAll('.course-empty')).toHaveLength(1);
      expect(host.querySelector('.course-empty a')?.getAttribute('href')).toBe('/learning/playlists');
      // Nothing to filter and no headings without anything below them.
      expect(host.querySelector('.lexicon__filters')).toBeNull();
      expect(host.textContent).not.toMatch(/Pick any entry|Click a topic/);
      expect(host.querySelectorAll('.page h2').length).toBeLessThanOrEqual(1);
      expect(await axeViolations(host)).toEqual([]);
    },
    AXE_PAGE_TIMEOUT
  );

  it('should say that a day does not exist instead of staying blank', async () => {
    const { host } = await open('/learning/units/1');

    expect(host.querySelector('h1')?.textContent).toBe('Unit not found.');
    expect(host.querySelectorAll('.course-empty')).toHaveLength(1);
  });

  it.each(['lexicon', 'trainer', 'units', 'units/1', 'roadmap'])(
    'should not call the course empty while /learning/%s is still loading',
    async (page) => {
      const pending = Object.fromEntries(Object.keys(EMPTY).map((file) => [file, NO_ANSWER_YET]));
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData(pending)] });
      const { fixture } = await RouterTestingHarness.create(`/learning/${page}`);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;

      expect(host.querySelector('.page')).not.toBeNull();
      expect(host.querySelector('.course-empty')).toBeNull();
      expect(host.textContent).not.toContain('Unit not found');
    }
  );

  it('should offer no search in an empty dictionary when a list is edited', async () => {
    const { host, settle } = await open('/learning/trainer');
    host.querySelector<HTMLElement>('.deck--create')?.click();
    await settle();

    expect(host.querySelector('app-playlist-editor .playlist-editor__delete')).not.toBeNull();
    expect(host.querySelector('#dict-search')).toBeNull();
  });

  it("should still offer the learner's own words", async () => {
    TestBed.inject(PlaylistsService).importJson(
      JSON.stringify({
        version: 1,
        ownWords: [{ id: 'own-1', term: 'Rucksack', article: 'der', plural: null, translation: 'backpack' }],
        playlists: [{ id: 'pl-1', title: 'Mine', wordIds: ['own-1'], createdAt: '2026-12-24' }]
      })
    );
    const { host, settle } = await open('/learning/trainer');
    host.querySelector<HTMLElement>('.deck--editable')?.click();
    await settle();

    expect(host.querySelector('.trainer__term')?.textContent).toContain('Rucksack');
  });
});

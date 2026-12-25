import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { NO_ANSWER_YET, provideLearningData } from '../../../testing/learning-data';
import { appConfig } from '../../app.config';
import { LocaleService } from '../i18n/locale.service';

describe('PageTitleStrategy', () => {
  const PAGES = [
    ['/', 'Ö-Servus: the German you hear in Austria', 'Ö-Servus: das Deutsch, das Sie in Österreich hören'],
    ['/impressum', 'Impressum · Ö-Servus', 'Impressum · Ö-Servus'],
    ['/datenschutz', 'Datenschutzerklärung · Ö-Servus', 'Datenschutzerklärung · Ö-Servus'],
    ['/learning', 'Today · Ö-Servus', 'Heute · Ö-Servus'],
    ['/learning/train/level/A1', 'Trainer · Ö-Servus', 'Trainer · Ö-Servus'],
    ['/learning/words', 'Lexicon · Ö-Servus', 'Lexikon · Ö-Servus'],
    ['/learning/words/lists', 'Playlists · Ö-Servus', 'Wortlisten · Ö-Servus'],
    ['/learning/course', 'Units · Ö-Servus', 'Einheiten · Ö-Servus'],
    ['/learning/course/1', 'Day 1 · Ö-Servus', 'Tag 1 · Ö-Servus'],
    ['/learning/course/map', 'Roadmap · Ö-Servus', 'Roadmap · Ö-Servus'],
    ['/learning/profile', 'Profile · Ö-Servus', 'Profil · Ö-Servus'],
    ['/learning/course/99', 'Day not found · Ö-Servus', 'Tag nicht gefunden · Ö-Servus'],
    ['/learning/course/abc', 'Day not found · Ö-Servus', 'Tag nicht gefunden · Ö-Servus'],
    ['/style-guide', 'UI Kit · Ö-Servus', 'UI Kit · Ö-Servus'],
    ['/nowhere', 'Page not found · Ö-Servus', 'Seite nicht gefunden · Ö-Servus'],
    ['/learning/nowhere', 'Page not found · Ö-Servus', 'Seite nicht gefunden · Ö-Servus']
  ];

  const title = (): string => TestBed.inject(Title).getTitle();

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        // The app's own providers: the title strategy has to be connected there.
        ...appConfig.providers,
        provideLearningData()
      ]
    });
    TestBed.inject(LocaleService).setLocale('en');
  });

  it.each(PAGES)('should name %s in both languages', async (url, english, german) => {
    const { fixture } = await RouterTestingHarness.create(url);
    await fixture.whenStable();
    expect(title()).toBe(english);

    // The page stays, the language of the menus changes.
    TestBed.inject(LocaleService).setLocale('de');
    await fixture.whenStable();
    expect(title()).toBe(german);
  });

  it.each([
    ['lexicon', '/learning/words'],
    ['playlists', '/learning/words/lists'],
    ['trainer', '/learning'],
    ['units', '/learning/course'],
    ['units/1', '/learning/course/1'],
    ['roadmap', '/learning/course/map']
  ])('should lead from the old address /learning/%s to %s', async (old, url) => {
    await RouterTestingHarness.create(`/learning/${old}`);

    expect(TestBed.inject(Router).url).toBe(url);
  });

  it('should follow from one day to the next, whether it exists or not', async () => {
    const harness = await RouterTestingHarness.create('/learning/course/99');
    for (const [day, name] of [['98', 'Day not found'], ['1', 'Day 1'], ['97', 'Day not found']]) {
      await harness.navigateByUrl(`/learning/course/${day}`);
      await harness.fixture.whenStable();
      expect(title()).toBe(`${name} · Ö-Servus`);
    }
  });

  it('should keep the name of a missing day when only the anchor changes', async () => {
    const harness = await RouterTestingHarness.create('/learning/course/99');
    await harness.fixture.whenStable();
    await harness.navigateByUrl('/learning/course/99#x');
    await harness.fixture.whenStable();

    expect(title()).toBe('Day not found · Ö-Servus');
  });

  it.each([['failed', undefined], ['still on their way', NO_ANSWER_YET]])(
    'should not call a day missing when the days are %s',
    async (_, units) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [...appConfig.providers, provideLearningData({ 'data/units.json': units })]
      });
      const { fixture } = await RouterTestingHarness.create('/learning/course/99');
      fixture.detectChanges();

      expect(title()).toBe('Day 99 · Ö-Servus');
    }
  );

  it('should not keep the name of the previous page', async () => {
    const harness = await RouterTestingHarness.create('/impressum');
    await harness.navigateByUrl('/');
    await harness.fixture.whenStable();

    expect(title()).toBe(PAGES[0][1]);
  });
});

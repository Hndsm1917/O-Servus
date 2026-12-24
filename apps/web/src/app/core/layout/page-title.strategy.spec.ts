import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { provideLearningData } from '../../../testing/learning-data';
import { routes } from '../../app.routes';
import { LocaleService } from '../i18n/locale.service';
import { PageTitleStrategy } from './page-title.strategy';

describe('PageTitleStrategy', () => {
  const PAGES = [
    ['/', 'Ö-Servus: the German you hear in Austria', 'Ö-Servus: das Deutsch, das Sie in Österreich hören'],
    ['/impressum', 'Impressum · Ö-Servus', 'Impressum · Ö-Servus'],
    ['/datenschutz', 'Datenschutzerklärung · Ö-Servus', 'Datenschutzerklärung · Ö-Servus'],
    ['/learning', 'Lexicon · Ö-Servus', 'Lexikon · Ö-Servus'],
    ['/learning/trainer', 'Trainer · Ö-Servus', 'Trainer · Ö-Servus'],
    ['/learning/playlists', 'Playlists · Ö-Servus', 'Wortlisten · Ö-Servus'],
    ['/learning/units', 'Units · Ö-Servus', 'Einheiten · Ö-Servus'],
    ['/learning/units/1', 'Day 1 · Ö-Servus', 'Tag 1 · Ö-Servus'],
    ['/learning/profile', 'Profile · Ö-Servus', 'Profil · Ö-Servus'],
    ['/learning/roadmap', 'Roadmap · Ö-Servus', 'Roadmap · Ö-Servus'],
    ['/style-guide', 'UI Kit · Ö-Servus', 'UI Kit · Ö-Servus']
  ];

  const title = (): string => TestBed.inject(Title).getTitle();

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideLearningData(),
        { provide: TitleStrategy, useExisting: PageTitleStrategy }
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

  it('should not keep the name of the previous page', async () => {
    const harness = await RouterTestingHarness.create('/impressum');
    await harness.navigateByUrl('/');
    await harness.fixture.whenStable();

    expect(title()).toBe(PAGES[0][1]);
  });
});

import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router, TitleStrategy } from '@angular/router';

import { provideLearningData } from '../../../testing/learning-data';
import { App } from '../../app';
import { routes } from '../../app.routes';
import { LocaleService } from '../i18n/locale.service';
import { PageTitleStrategy } from '../layout/page-title.strategy';

describe('PageNavigation', () => {
  let fixture: ComponentFixture<App>;
  let host: HTMLElement;

  const go = async (url: string): Promise<void> => {
    await TestBed.inject(Router).navigateByUrl(url);
    await fixture.whenStable();
  };
  const announced = (): string => host.querySelector('[aria-live="polite"]')?.textContent ?? '';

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
    fixture = TestBed.createComponent(App);
    host = fixture.nativeElement as HTMLElement;
    // Focus only moves inside the document.
    document.body.append(host);
  });

  afterEach(() => host.remove());

  it('should leave focus and silence alone on the first page', async () => {
    await go('/learning/profile');

    expect(host.contains(document.activeElement)).toBe(false);
    expect(announced()).toBe('');
  });

  it('should move focus from the menu to the new page and say its name', async () => {
    await go('/learning/profile');
    const live = host.querySelector('[aria-live="polite"]');
    const link = host.querySelector<HTMLAnchorElement>('a[href="/learning/units"]');
    link?.focus();
    link?.click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(host.querySelector('main'));
    expect(host.querySelector('[aria-live="polite"]')).toBe(live);
    expect(announced()).toBe('Units · Ö-Servus');
  });

  it('should follow into another layout and between two days', async () => {
    await go('/impressum');
    await go('/learning/units/1');
    expect(document.activeElement).toBe(host.querySelector('main'));

    host.querySelector<HTMLElement>('a')?.focus();
    await go('/learning/units/2');
    expect(document.activeElement).toBe(host.querySelector('main'));
    expect(announced()).toBe('Day 2 · Ö-Servus');
  });

  it('should not take focus when only the anchor changes', async () => {
    await go('/impressum');
    const link = host.querySelector<HTMLElement>('footer a');
    link?.focus();
    await go('/impressum#top');

    expect(document.activeElement).toBe(link);
    expect(announced()).toBe('');
  });
});

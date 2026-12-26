import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { Router } from '@angular/router';

import { provideLearningData } from '../../../testing/learning-data';
import { App } from '../../app';
import { appConfig } from '../../app.config';
import { LocaleService } from '../i18n/locale.service';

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
        // The app's own providers: the title strategy has to be connected there.
        ...appConfig.providers,
        provideLearningData()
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
    const link = host.querySelector<HTMLAnchorElement>('a[href="/learning/course"]');
    link?.focus();
    link?.click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(host.querySelector('main'));
    expect(host.querySelector('[aria-live="polite"]')).toBe(live);
    expect(announced()).toBe('Units · Ö-Servus');
  });

  it('should follow into another layout and between two days', async () => {
    await go('/impressum');
    await go('/learning/course/2');
    expect(document.activeElement).toBe(host.querySelector('main'));
    // The course of this test has one day.
    expect(announced()).toBe('Day not found · Ö-Servus');

    host.querySelector<HTMLElement>('a')?.focus();
    await go('/learning/course/1');
    expect(document.activeElement).toBe(host.querySelector('main'));
    expect(announced()).toBe('Day 1 · Ö-Servus');
  });

  it('should follow the language of the menus', async () => {
    await go('/learning/profile');
    await go('/learning/course');
    TestBed.inject(LocaleService).setLocale('de');
    await fixture.whenStable();

    expect(announced()).toBe('Einheiten · Ö-Servus');
  });

  it('should take focus on the way back to an address with an anchor', async () => {
    // The app does this on start; without it nobody hears the browser's Back.
    TestBed.inject(Router).setUpLocationChangeListener();
    await go('/#signup');
    await go('/impressum');
    host.querySelector<HTMLElement>('footer a')?.focus();
    TestBed.inject(Location).back();
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/#signup'));
    await fixture.whenStable();

    expect(document.activeElement).toBe(host.querySelector('main'));
  });

  it('should not take focus when only a parameter changes', async () => {
    await go('/learning/train/day/1');
    const gender = host.querySelectorAll<HTMLElement>('.toggle')[1];
    gender.focus();
    gender.click();
    await fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/learning/train/day/1?mode=gender');
    expect(document.activeElement).toBe(gender);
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

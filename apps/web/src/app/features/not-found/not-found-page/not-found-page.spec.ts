import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../testing/axe';
import { provideLearningData } from '../../../../testing/learning-data';
import { routes } from '../../../app.routes';

describe('NotFoundPage', () => {
  let host: HTMLElement;

  const open = async (url: string): Promise<void> => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideLearningData()] });
    const { fixture } = await RouterTestingHarness.create(url);
    await fixture.whenStable();
    host = fixture.nativeElement as HTMLElement;
  };

  it.each([
    ['/nowhere', 'landing'],
    ['/impressum/old', 'landing'],
    ['/learning/nowhere', 'learning'],
    ['/learning/train', 'learning'],
    ['/learning/course/1/exercises', 'learning']
  ])('should answer %s in the frame of the %s area', async (url, surface) => {
    await open(url);

    // The address stays: a typing mistake can be corrected there.
    expect(TestBed.inject(Router).url).toBe(url);
    expect(host.querySelector('h1')?.textContent).toBe('Page not found');
    expect(host.querySelectorAll('main#main-content')).toHaveLength(1);
    expect(host.querySelector('main')?.closest('[data-surface]')?.getAttribute('data-surface')).toBe(surface);
    expect([...host.querySelectorAll('main a.btn')].map((link) => link.getAttribute('href'))).toEqual(['/learning', '/']);
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should not stand in the way of the pages that exist', async () => {
    await open('/');

    expect(host.querySelector('app-landing-page')).not.toBeNull();
  });
});

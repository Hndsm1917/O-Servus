import { Location } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../testing/axe';
import { settle } from '../testing/settle';
import { adminWord, SEMMEL } from '../testing/words';
import { App } from './app';
import { appConfig } from './app.config';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let http: HttpTestingController;
  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const said = (): string => host().querySelector('[aria-live=polite]')?.textContent ?? '';

  async function go(url: string): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    await settle(fixture);
    const words = [SEMMEL, adminWord('gehen')];
    for (const { request, flush } of http.match(() => true).map((item) => ({ request: item.request, flush: item.flush.bind(item) }))) {
      const id = request.url.split('/lexemes/')[1];
      flush(id ? (words.find((word) => word.id === id) ?? null) : words);
    }
    await settle(fixture);
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(App);
    // Focus only works in the document.
    document.body.append(fixture.nativeElement);
    await go('/words');
  });
  afterEach(() => host().remove());

  it('leaves the first page to the browser', () => {
    expect(document.activeElement).toBe(document.body);
    expect(said()).toBe('');
  });

  it('moves the focus to a new page and says its name', async () => {
    await go('/words/semmel');
    expect(document.activeElement?.id).toBe('main-content');
    expect(said()).toBe('Word · Ö-Servus admin');
  });

  it('says the name again for the next word, although it is the same', async () => {
    await go('/words/semmel');
    const heard: string[] = [];
    const live = host().querySelector('[aria-live=polite]') as HTMLElement;
    const observer = new MutationObserver(() => heard.push(said()));
    observer.observe(live, { characterData: true, childList: true, subtree: true });
    await go('/words/gehen');
    observer.disconnect();
    expect(document.activeElement?.id).toBe('main-content');
    expect(heard.at(-1)).toBe('Word · Ö-Servus admin');
  });

  it('moves the focus with "back" as well', async () => {
    TestBed.inject(Router).setUpLocationChangeListener();
    await go('/words/semmel');
    host().querySelector('input')?.focus();
    TestBed.inject(Location).back();
    await settle(fixture);
    expect(TestBed.inject(Router).url).toBe('/words');
    expect(document.activeElement?.id).toBe('main-content');
    expect(said()).toBe('Words · Ö-Servus admin');
  });

  it('leaves the focus in the field when a new word gets its address', async () => {
    await go('/words/new');
    const headword = host().querySelector('form input') as HTMLInputElement;
    headword.focus();
    headword.value = 'gehen';
    headword.dispatchEvent(new Event('input'));
    host().querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne('/api/admin/lexemes').flush(adminWord('gehen'));
    await settle(fixture);
    expect(TestBed.inject(Router).url).toBe('/words/gehen');
    expect(document.activeElement).toBe(headword);
  });

  it('leaves the focus in the field while a filter changes the address', async () => {
    const search = host().querySelector('input') as HTMLInputElement;
    search.focus();
    search.value = 'semm';
    search.dispatchEvent(new Event('input'));
    await settle(fixture);
    expect(TestBed.inject(Router).url).toBe('/words?q=semm');
    expect(document.activeElement).toBe(search);
    // Even when the address changes without the page having asked for it.
    await go('/words?q=ge');
    expect(document.activeElement).toBe(search);
  });

  it('marks the current section and is accessible', { timeout: AXE_PAGE_TIMEOUT }, async () => {
    expect(host().querySelector('[aria-current=page]')?.textContent).toBe('Words');
    await go('/words/semmel');
    expect(host().querySelector('[aria-current=page]')?.textContent).toBe('Words');
    expect(await axeViolations(host())).toEqual([]);
  });
});

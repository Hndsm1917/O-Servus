import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { AdminLexeme } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../testing/axe';
import { settle } from '../../../../testing/settle';
import { adminWord, SEMMEL } from '../../../../testing/words';
import { WordList } from './word-list';

describe('WordList', () => {
  const WORDS = [
    SEMMEL,
    adminWord('gehen', { headword: 'gehen', partOfSpeech: 'verb', translation: 'to go' }, {
      dayIds: [],
      issues: [{ code: 'verb-forms-missing', severity: 'warning' }]
    }),
    adminWord('neu', { headword: '', translation: '', partOfSpeech: null, level: null }, {
      ready: false,
      hasDraft: true,
      dayIds: []
    })
  ];

  async function open(url: string, words: AdminLexeme[] = WORDS) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'words', component: WordList }])
      ]
    });
    const harness = await RouterTestingHarness.create(url);
    TestBed.inject(HttpTestingController).expectOne('/api/admin/lexemes').flush(words);
    await settle(harness.fixture);
    const host = harness.routeNativeElement as HTMLElement;
    const rows = () => [...host.querySelectorAll('tbody tr')].map((row) => row.querySelector('th')?.textContent?.trim());
    return { harness, host, rows };
  }

  it('shows every word with its article, gaps and state', async () => {
    const { host, rows } = await open('/words');
    expect(rows()).toEqual(['die Semmel', 'gehen', '(no word yet)']);
    expect(host.querySelector('tbody tr:nth-child(2)')?.textContent).toContain('verb forms');
    expect(host.querySelector('[role=status]')?.textContent).toBe('3 words');
  });

  it('takes the filter from the address and passes it on to the word', async () => {
    const { host, rows } = await open('/words?pos=verb');
    expect(rows()).toEqual(['gehen']);
    expect(host.querySelector('[role=status]')?.textContent).toBe('1 of 3 words');
    expect(host.querySelector('tbody a')?.getAttribute('href')).toBe('/words/gehen?pos=verb');
  });

  it('writes the filter into the address and clears it', async () => {
    const { harness, host, rows } = await open('/words');
    const search = host.querySelector('input') as HTMLInputElement;
    search.value = 'semm';
    search.dispatchEvent(new Event('input'));
    await settle(harness.fixture);
    expect(rows()).toEqual(['die Semmel']);
    expect(TestBed.inject(Router).url).toBe('/words?q=semm');

    [...host.querySelectorAll('button')].find((button) => button.textContent?.includes('Clear'))?.click();
    await settle(harness.fixture);
    expect(rows()).toHaveLength(3);
    expect(search.value).toBe('');
    expect(TestBed.inject(Router).url).toBe('/words');
  });

  it('keeps up with fast typing: the address follows, it does not push back', async () => {
    const { harness, host } = await open('/words');
    const search = host.querySelector('input') as HTMLInputElement;
    for (const text of ['s', 'se', 'sem']) {
      search.value = text;
      search.dispatchEvent(new Event('input'));
      // Only promises, no timers: the address is there before the next key can arrive.
      for (let i = 0; i < 100; i++) await Promise.resolve();
      expect(TestBed.inject(Router).url).toBe(`/words?q=${text}`);
    }
    await settle(harness.fixture);
    expect(search.value).toBe('sem');
    expect(TestBed.inject(Router).url).toBe('/words?q=sem');
  });

  it('explains an API that does not answer and tries again', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'words', component: WordList }])]
    });
    const harness = await RouterTestingHarness.create('/words');
    const http = TestBed.inject(HttpTestingController);
    http.expectOne('/api/admin/lexemes').flush('', { status: 504, statusText: 'Gateway Timeout' });
    await settle(harness.fixture);
    const host = harness.routeNativeElement as HTMLElement;
    expect(host.querySelector('[role=alert]')?.textContent).toContain('pnpm start:admin');

    host.querySelector<HTMLButtonElement>('[role=alert] button')?.click();
    http.expectOne('/api/admin/lexemes').flush([]);
    await settle(harness.fixture);
    expect(host.querySelector('[role=alert]')).toBeNull();
    expect(host.textContent).toContain('No words yet.');
  });

  it.each([
    [404, { message: 'Cannot GET /api/admin/lexemes' }, 'The API runs without the admin.'],
    [503, { message: 'Content not loaded (run db:seed)' }, 'Run "pnpm db:seed".'],
    [403, { message: 'The admin answers only its own page' }, 'Open http://localhost:4300.'],
    [500, { message: 'Internal server error' }, 'Something went wrong.'],
    [500, 'Error occurred while trying to proxy', 'pnpm start:admin']
  ])('says what to do about an answer %i', async (code, body, text) => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: 'words', component: WordList }])]
    });
    const harness = await RouterTestingHarness.create('/words');
    TestBed.inject(HttpTestingController).expectOne('/api/admin/lexemes').flush(body, { status: code, statusText: 'x' });
    await settle(harness.fixture);
    expect(harness.routeNativeElement?.querySelector('[role=alert]')?.textContent).toContain(text);
  });

  it('is accessible', { timeout: AXE_PAGE_TIMEOUT }, async () => {
    const { host } = await open('/words');
    expect(await axeViolations(host)).toEqual([]);
  });
});

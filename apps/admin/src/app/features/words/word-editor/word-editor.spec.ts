import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { AdminLexeme, LexemeDraft } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../testing/axe';
import { settle as settled } from '../../../../testing/settle';
import { adminWord, SEMMEL } from '../../../../testing/words';
import { appConfig } from '../../../app.config';

const API = '/api/admin/lexemes';

describe('WordEditor', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  const host = (): HTMLElement => harness.routeNativeElement as HTMLElement;
  const settle = (): Promise<void> => settled(harness.fixture);
  const url = (): string => TestBed.inject(Router).url;
  const status = (): string => host().querySelector('[role=status]')?.textContent?.trim() ?? '';

  /** The real routes, so the guard and the input from the address are part of the test. */
  async function open(address: string, word: AdminLexeme | null, words: AdminLexeme[] = word ? [word] : []) {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(address);
    http.expectOne(API).flush(words);
    if (word) http.expectOne(`${API}/${word.id}`).flush(word);
    await settle();
  }

  function field(label: string): HTMLInputElement {
    const found = [...host().querySelectorAll('label')].find((item) => item.textContent?.trim() === label);
    if (!found) throw new Error(`No field "${label}"`);
    return (found.control ?? found.querySelector('input')) as HTMLInputElement;
  }

  async function type(label: string, value: string): Promise<void> {
    const control = field(label);
    control.value = value;
    control.dispatchEvent(new Event(control.matches('select') ? 'change' : 'input'));
    await settle();
  }

  async function press(label: string): Promise<void> {
    const button = [...host().querySelectorAll('button')].find((item) => item.textContent?.trim() === label);
    if (!button) throw new Error(`No button "${label}"`);
    // jsdom does not submit a form from a button outside of it.
    if (button.type === 'submit') host().querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    else button.click();
    await settle();
  }

  afterEach(() => {
    vi.restoreAllMocks();
    http.verify();
  });

  it('creates a word with the first save and stays on it under its own address', async () => {
    await open('/words/new?level=A1', null);
    await type('German word or phrase', 'Tram');
    await press('Save draft');

    const request = http.expectOne(API);
    expect(request.request.method).toBe('POST');
    const content = (request.request.body as { content: LexemeDraft }).content;
    expect(content.headword).toBe('Tram');
    request.flush({ id: 'abc', content, version: 1, hasDraft: true, ready: false, dayIds: [], issues: [] });
    await settle();

    expect(url()).toBe('/words/abc?level=A1');
    expect(status()).toContain('Draft saved.');
    expect(field('German word or phrase').value).toBe('Tram');
  });

  it('sends the version it has read', async () => {
    const word = { ...SEMMEL, version: 4, hasDraft: true };
    await open('/words/semmel', word);
    await type('English translation', 'roll');
    expect(status()).toContain('unsaved');
    await press('Save draft');

    const request = http.expectOne(`${API}/semmel/draft`);
    expect(request.request.body).toEqual({ version: 4, content: { ...word.content, translation: 'roll' } });
    request.flush({ ...word, version: 5, content: { ...word.content, translation: 'roll' } });
    await settle();
    expect(status()).toContain('Draft saved.');
  });

  it('says what is missing instead of making an incomplete word ready', async () => {
    await open('/words/new', null);
    await type('German word or phrase', 'Tram');
    await type('Part of speech', 'noun');
    expect(host().querySelector('[aria-invalid]')).toBeNull();
    await press('Mark as ready');

    const request = http.expectOne(API);
    const content = (request.request.body as { content: LexemeDraft }).content;
    request.flush({
      id: 'abc',
      content,
      version: 1,
      hasDraft: true,
      ready: false,
      dayIds: [],
      issues: [{ code: 'level-missing', severity: 'error' }]
    });
    await settle();
    http.expectOne(API).flush([]);
    await settle();

    expect(status()).toContain('Choose the level.');
    expect(status()).toContain('Choose the article.');
    expect(document.activeElement).toBe(host().querySelector('[role=status]'));
    expect(field('Level').getAttribute('aria-invalid')).toBe('true');
    expect(field('German word or phrase').hasAttribute('aria-invalid')).toBe(false);
  });

  it('marks a complete draft as ready', async () => {
    const word = { ...SEMMEL, version: 2, hasDraft: true };
    await open('/words/semmel', word);
    await press('Mark as ready');
    const request = http.expectOne(`${API}/semmel/ready`);
    expect(request.request.body).toEqual({ version: 2 });
    request.flush({ ...SEMMEL, version: 3 });
    await settle();
    expect(status()).toContain('Ready.');

    // The next change starts from the ready word, and says so.
    await type('English translation', 'roll');
    await press('Save draft');
    expect(http.expectOne(`${API}/semmel/draft`).request.body.version).toBe(3);
  });

  it('keeps the text on the screen when somebody else was faster', async () => {
    await open('/words/semmel', SEMMEL);
    await type('English translation', 'roll');
    await press('Save draft');
    http.expectOne(`${API}/semmel/draft`).flush({}, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(host().querySelector('[role=alert]')?.textContent).toContain('Somebody saved this');
    expect(field('English translation').value).toBe('roll');
  });

  it('asks before unsaved changes are lost, also between two words', async () => {
    const other = adminWord('gehen');
    await open('/words/semmel', SEMMEL, [SEMMEL, other]);
    await type('English translation', 'roll');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await TestBed.inject(Router).navigateByUrl('/words/gehen');
    expect(confirm).toHaveBeenCalledOnce();
    expect(url()).toBe('/words/semmel');
    expect(field('English translation').value).toBe('roll');

    confirm.mockReturnValue(true);
    await TestBed.inject(Router).navigateByUrl('/words/gehen');
    await settle();
    http.expectOne(`${API}/gehen`).flush(other);
    await settle();
    expect(field('English translation').value).toBe('gehen (en)');
  });

  it('needs a plural or the word that there is none', async () => {
    const noun = { article: 'die', plural: null, genitive: null, noPlural: false } as const;
    await open('/words/semmel', { ...SEMMEL, content: { ...SEMMEL.content, noun } });
    expect(host().textContent).toContain('Enter the plural or tick "No plural".');
    field('No plural').click();
    await settle();
    expect(host().textContent).not.toContain('Enter the plural or tick "No plural".');
    expect(field('Plural').disabled).toBe(true);
  });

  it('links to the word that is already there', async () => {
    await open('/words/new', null, [SEMMEL]);
    await type('German word or phrase', 'semmel');
    expect(host().querySelector('a[href="/words/semmel"]')?.textContent).toContain('die Semmel');
  });

  it('does not send an address that the API would refuse', async () => {
    await open('/words/semmel', SEMMEL);
    await type('Address of the picture', 'http://example.org/a.jpg');
    await press('Save draft');
    expect(status()).toContain('https://');
    expect(field('Address of the picture').getAttribute('aria-invalid')).toBe('true');
  });

  it('deletes a word that was never ready', async () => {
    const word = { ...SEMMEL, ready: false, version: 3, hasDraft: true };
    await open('/words/semmel?q=x', word);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await press('Delete draft');
    http.expectOne(`${API}/semmel/draft?version=3`).flush(null);
    await settle();
    expect(url()).toBe('/words?q=x');
    http.expectOne(API).flush([]);
  });

  it('is accessible as a noun, a verb and with mistakes', { timeout: AXE_PAGE_TIMEOUT }, async () => {
    await open('/words/semmel', { ...SEMMEL, version: 1, hasDraft: true });
    expect(await axeViolations(host())).toEqual([]);
    await type('Part of speech', 'verb');
    await type('ich', 'gehe');
    expect(await axeViolations(host())).toEqual([]);
  });
});

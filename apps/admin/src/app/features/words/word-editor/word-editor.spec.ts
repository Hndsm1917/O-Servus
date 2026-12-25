import { Location } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { AdminLexeme, LexemeDraft, LexemeIssue } from '@o-servus/shared';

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

  /** The API decides whether a word is ready, and says why not. */
  async function refuse(id: string, issues: LexemeIssue[]): Promise<void> {
    http.expectOne(`${API}/${id}/ready`).flush(
      { statusCode: 422, message: 'The word is not complete', issues },
      { status: 422, statusText: 'Unprocessable Entity' }
    );
    await settle();
  }

  afterEach(() => {
    vi.restoreAllMocks();
    http.verify();
  });

  it('creates a word with the first save and stays on it under its own address', async () => {
    await open('/words/new?level=A1', null);
    await type('German word or phrase', 'Tram');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate');
    await press('Save draft');

    const request = http.expectOne(API);
    expect(request.request.method).toBe('POST');
    const content = (request.request.body as { content: LexemeDraft }).content;
    expect(content.headword).toBe('Tram');
    request.flush({ id: 'abc', content, version: 1, hasDraft: true, ready: false, dayIds: [], issues: [] });
    await settle();

    expect(url()).toBe('/words/abc?level=A1');
    // The page stays where it is. Tests do not scroll, so only the wish can be checked.
    expect(navigate).toHaveBeenCalledWith(['/words', 'abc'], expect.objectContaining({ scroll: 'manual' }));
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
    await refuse('abc', [{ code: 'level-missing', severity: 'error' }]);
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

  it('stays while a change is on its way, and keeps what is typed meanwhile', async () => {
    await open('/words/semmel', SEMMEL);
    await type('English translation', 'roll');
    await press('Save draft');
    await type('Genitive', 'der Semmel!');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await TestBed.inject(Router).navigateByUrl('/words');
    expect(url()).toBe('/words/semmel');

    const request = http.expectOne(`${API}/semmel/draft`);
    request.flush({ ...SEMMEL, version: 1, hasDraft: true, content: request.request.body.content });
    await settle();
    expect(field('Genitive').value).toBe('der Semmel!');
    expect(status()).toContain('unsaved');
  });

  it('warns before the tab is closed, but only when something would be lost', async () => {
    const close = (): boolean => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
    await open('/words/semmel', SEMMEL);
    expect(close()).toBe(false);
    await type('English translation', 'roll');
    expect(close()).toBe(true);
    await type('English translation', 'bread roll');
    expect(close()).toBe(false);
  });

  it('ignores the late answer for a word that has been left', async () => {
    const gehen = adminWord('gehen');
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/words/semmel');
    http.expectOne(API).flush([]);
    const late = http.expectOne(`${API}/semmel`);
    await TestBed.inject(Router).navigateByUrl('/words/gehen');
    await settle();
    http.expectOne(`${API}/gehen`).flush(gehen);
    late.flush(SEMMEL);
    await settle();
    expect(field('German word or phrase').value).toBe('gehen');
  });

  it('goes back to where the new word was started, not to the empty form', async () => {
    await open('/words/semmel', SEMMEL);
    // The application does this when it starts.
    TestBed.inject(Router).setUpLocationChangeListener();
    await TestBed.inject(Router).navigateByUrl('/words/new');
    await settle();
    await type('German word or phrase', 'Tram');
    await press('Save draft');
    const tram = adminWord('tram', { headword: 'Tram' });
    http.expectOne(API).flush(tram);
    await settle();
    expect(url()).toBe('/words/tram');

    TestBed.inject(Location).back();
    await settle();
    expect(url()).toBe('/words/semmel');
    http.expectOne(`${API}/semmel`).flush(SEMMEL);
  });

  it('knows a word that has just been renamed when the next one is typed', async () => {
    await open('/words/semmel', SEMMEL);
    await type('German word or phrase', 'Weckerl');
    await press('Save draft');
    const request = http.expectOne(`${API}/semmel/draft`);
    request.flush({ ...SEMMEL, version: 1, hasDraft: true, content: request.request.body.content });
    await settle();
    await TestBed.inject(Router).navigateByUrl('/words/new');
    await settle();
    await type('German word or phrase', 'Weckerl');
    expect(host().querySelector('a[href="/words/semmel"]')?.textContent).toContain('die Weckerl');
  });

  it('explains a duplicate only the API can see, until the word is changed or free', async () => {
    // Ready as "Semmel", and just being renamed: the list shows the new spelling.
    const renamed = { ...SEMMEL, hasDraft: true, content: { ...SEMMEL.content, headword: 'Weckerl' } };
    // Nothing was wrong when it was opened: the other word came from another tab.
    const word = adminWord('abc', SEMMEL.content, { version: 1, ready: false, hasDraft: true });
    await open('/words/abc', word, [word]);
    await press('Mark as ready');
    await refuse('abc', [{ code: 'duplicate', severity: 'error', lexemeId: 'semmel' }]);
    http.expectOne(API).flush([renamed, word]);
    await settle();
    const other = (): string | undefined => host().querySelector('.word-editor__twins')?.textContent ?? undefined;
    expect(status()).toContain('This word already exists with the same part of speech.');
    expect(document.activeElement).toBe(host().querySelector('[role=status]'));
    expect(other()).toMatch(/die Weckerl\s+is being renamed/);

    // What the API said was about the old text.
    await type('German word or phrase', 'Kornspitz');
    expect(other()).toBeUndefined();
    expect(field('German word or phrase').hasAttribute('aria-invalid')).toBe(false);
    await type('German word or phrase', 'Semmel');
    expect(other()).toBeDefined();

    await press('Mark as ready');
    http.expectOne(`${API}/abc/ready`).flush({ ...word, version: 2, ready: true, hasDraft: false });
    await settle();
    expect(status()).toContain('Ready.');
  });

  it('does not take the focus from somebody who types while the answer comes', async () => {
    const word = adminWord('abc', SEMMEL.content, { version: 1, ready: false, hasDraft: true });
    await open('/words/abc', word);
    await press('Mark as ready');
    field('English translation').focus();
    await type('English translation', 'roll');
    await refuse('abc', [{ code: 'duplicate', severity: 'error', lexemeId: 'semmel' }]);
    http.expectOne(API).flush([word]);
    await settle();
    expect(document.activeElement).toBe(field('English translation'));
    expect(status()).toContain('unsaved');
  });

  it('keeps what is typed while the word is being made ready', async () => {
    await open('/words/semmel', { ...SEMMEL, version: 2, hasDraft: true });
    await press('Mark as ready');
    await type('English translation', 'roll');
    http.expectOne(`${API}/semmel/ready`).flush({ ...SEMMEL, version: 3 });
    await settle();
    expect(field('English translation').value).toBe('roll');
    expect(status()).toContain('unsaved');
  });

  it.each([
    ['Word "semmel" not found', 'This word no longer exists.'],
    ['Cannot GET /api/admin/lexemes/semmel', 'The API runs without the admin.']
  ])('tells a word that is gone from an API without the admin: %s', async (message, text) => {
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/words/semmel');
    http.expectOne(API).flush([]);
    http.expectOne(`${API}/semmel`).flush({ message }, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(host().querySelector('[role=alert]')?.textContent).toContain(text);
  });

  it('makes no word out of an empty form', async () => {
    await open('/words/new', null);
    await press('Mark as ready');
    expect(status()).toContain('nothing new');
    expect(field('German word or phrase').getAttribute('aria-invalid')).toBe('true');
  });

  it('turns a pasted tab into a space', async () => {
    await open('/words/new', null);
    const headword = field('German word or phrase');
    headword.value = 'Kassa\tdie Kassen';
    headword.setSelectionRange(6, 6);
    headword.dispatchEvent(new Event('input'));
    await settle();
    expect(headword.value).toBe('Kassa die Kassen');
    expect(headword.selectionStart).toBe(6);
    await press('Save draft');
    const request = http.expectOne(API);
    expect(request.request.body.content.headword).toBe('Kassa die Kassen');
    request.flush({ message: ['content.headword: is wrong'] }, { status: 400, statusText: 'Bad Request' });
    await settle();
    expect(host().querySelector('[role=alert]')?.textContent).toContain('content.headword: is wrong');
    expect(field('German word or phrase').value).toBe('Kassa die Kassen');
  });

  it('loads the current version only when asked, and loses nothing without an answer', async () => {
    await open('/words/semmel', SEMMEL);
    await type('English translation', 'roll');
    await press('Save draft');
    const conflict = { status: 409, statusText: 'Conflict' };
    http.expectOne(`${API}/semmel/draft`).flush({}, conflict);
    await settle();

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await press('Load the current version');
    expect(confirm).toHaveBeenCalledOnce();

    confirm.mockReturnValue(true);
    await press('Load the current version');
    http.expectOne(`${API}/semmel`).flush('', { status: 504, statusText: 'Gateway Timeout' });
    await settle();
    expect(field('English translation').value).toBe('roll');

    await press('Save draft');
    http.expectOne(`${API}/semmel/draft`).flush({}, conflict);
    await settle();
    await press('Load the current version');
    http.expectOne(`${API}/semmel`).flush({ ...SEMMEL, content: { ...SEMMEL.content, translation: 'bun' } });
    await settle();
    expect(field('English translation').value).toBe('bun');
  });

  it('refuses "back" without losing its place in the history', async () => {
    const gehen = adminWord('gehen');
    await open('/words/gehen', gehen, [SEMMEL, gehen]);
    TestBed.inject(Router).setUpLocationChangeListener();
    await TestBed.inject(Router).navigateByUrl('/words/semmel');
    await settle();
    http.expectOne(`${API}/semmel`).flush(SEMMEL);
    await settle();
    await type('English translation', 'roll');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    TestBed.inject(Location).back();
    await settle();
    expect(url()).toBe('/words/semmel');

    confirm.mockReturnValue(true);
    TestBed.inject(Location).back();
    await settle();
    expect(url()).toBe('/words/gehen');
    http.expectOne(`${API}/gehen`).flush(gehen);
  });

  it('keeps the focus with an example that moves, and near one that is gone', async () => {
    const examples = ['a', 'b'].map((id) => ({ id, text: id, translation: id, audioUrl: null }));
    await open('/words/semmel', { ...SEMMEL, content: { ...SEMMEL.content, examples } });
    const click = async (label: string): Promise<void> => {
      host().querySelector<HTMLElement>(`[aria-label="${label}"]`)?.click();
      await settle();
    };
    await click('Move example 2 up');
    expect(document.activeElement?.querySelector('legend')?.textContent).toBe('Example 1');
    expect(document.activeElement?.querySelector('input')?.value).toBe('b');
    await click('Remove example 1');
    expect(document.activeElement?.textContent?.trim()).toBe('Add example');
  });

  it('puts the examples in another order', async () => {
    const examples = ['a', 'b', 'c'].map((id) => ({ id, text: id, translation: id, audioUrl: null }));
    await open('/words/semmel', { ...SEMMEL, content: { ...SEMMEL.content, examples } });
    const order = (): string[] =>
      [...host().querySelectorAll('.preview__example [lang=de]')].map((item) => item.textContent ?? '');
    host().querySelector<HTMLElement>('[aria-label="Move example 1 down"]')?.click();
    await settle();
    expect(order()).toEqual(['b', 'a', 'c']);
    host().querySelector<HTMLElement>('[aria-label="Move example 3 up"]')?.click();
    await settle();
    expect(order()).toEqual(['b', 'c', 'a']);
    host().querySelector<HTMLElement>('[aria-label="Remove example 1"]')?.click();
    await settle();
    expect(order()).toEqual(['c', 'a']);
  });

  it('previews only the forms the site will get', async () => {
    await open('/words/semmel', SEMMEL);
    const preview = (): string => host().querySelector('app-word-preview')?.textContent ?? '';
    await type('Part of speech', 'verb');
    await type('ich', 'semmle');
    expect(preview()).toContain('semmle');
    expect(preview()).not.toContain('die Semmeln');
    await type('Part of speech', 'noun');
    expect(preview()).toContain('die Semmeln');
    expect(preview()).not.toContain('semmle');
  });

  it('previews the forms of a verb in the order of a grammar table', async () => {
    // As the database returns them.
    const present = { du: 'gehst', er: 'geht', ich: 'gehe', ihr: 'geht', sie: 'gehen', wir: 'gehen' };
    const verb = { auxiliary: 'sein', separable: false, irregular: true, present, praeteritum: 'ging', partizip2: 'gegangen' } as const;
    await open('/words/gehen', adminWord('gehen', { headword: 'gehen', partOfSpeech: 'verb', verb }));
    const pronouns = [...host().querySelectorAll('app-word-preview dt')].map((item) => item.textContent);
    expect(pronouns.slice(0, 6)).toEqual(['ich', 'du', 'er, sie, es', 'wir', 'ihr', 'sie, Sie']);
  });

  it('needs a plural or the word that there is none', async () => {
    const noun = { article: 'die', plural: null, genitive: null, noPlural: false } as const;
    await open('/words/semmel', { ...SEMMEL, content: { ...SEMMEL.content, noun } });
    expect(host().textContent).toContain('Enter the plural or tick "No plural".');
    await type('Plural', 'die Semmeln');
    field('No plural').click();
    await settle();
    expect(host().textContent).not.toContain('Enter the plural or tick "No plural".');
    expect(field('Plural').disabled).toBe(true);
    expect(field('Plural').value).toBe('');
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

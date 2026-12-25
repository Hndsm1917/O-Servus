import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { MockInstance } from 'vitest';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { provideLearningData } from '../../../../../testing/learning-data';
import { PlaylistsPage } from '../playlists-page/playlists-page';
import { PlaylistsService } from '../playlists.service';

const KASSA = 'Wort;Übersetzung;Beispiel;Österreichisch;Notiz\nSackerl;bag;Ein Sackerl, bitte.;ja;x\nTür;;;;\n';

describe('WordListImport', () => {
  let fixture: ComponentFixture<PlaylistsPage>;
  let host: HTMLElement;

  const text = (selector: string): string =>
    host.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const status = (): string => text('dialog [role=status]');

  async function press(selector: string): Promise<void> {
    host.querySelector<HTMLElement>(selector)?.click();
    await fixture.whenStable();
  }

  /** Chooses the files one after another and waits until the name of the last one is on the page. */
  async function choose(...files: File[]): Promise<void> {
    const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
    for (const file of files) {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
    }
    await vi.waitFor(() => expect(status()).toContain(files.at(-1)?.name));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    host.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
  }

  const full = (): MockInstance =>
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });

  afterEach(() => vi.restoreAllMocks());
  beforeEach(async () => {
    localStorage.clear();
    stubDialog();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(PlaylistsPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    await press('.playlists__load');
  });

  it('shows what was understood and adds it as a new list', { timeout: AXE_PAGE_TIMEOUT }, async () => {
    await choose(new File([KASSA], 'An der Kassa.csv'));

    expect(status()).toContain('An der Kassa.csv 1 word · rows to check: 1');
    expect(text('.word-list-import__words')).toMatch(/Sackerl · bag Austrian ?Ein Sackerl, bitte\./);
    expect(text('dialog')).toContain('Row 3: skipped, the translation is missing');
    // Said aloud together with the number of words.
    expect(status()).toContain('Columns that are not used: Notiz');
    expect(host.querySelector<HTMLInputElement>('#word-list-title')?.value).toBe('An der Kassa');
    expect(TestBed.inject(PlaylistsService).playlists()).toEqual([]);
    expect(await axeViolations(host)).toEqual([]);

    await submit();
    expect(host.querySelector('dialog')).toBeNull();
    expect(text('.playlists__status')).toMatch(/^List added: An der Kassa ?1 word$/);
    expect(text('.playlists .panel__title')).toBe('An der Kassa');
    expect(TestBed.inject(PlaylistsService).ownWords()).toMatchObject([
      { term: 'Sackerl', example: 'Ein Sackerl, bitte.', isAustrian: true }
    ]);
  });

  it('explains a file it cannot use, and drops the words of the one before', async () => {
    await choose(new File([KASSA], 'kassa.csv'));
    await choose(new File(['Wort;Artikel;Notiz\nTür;die;x'], 'broken.csv'));

    expect(status()).toContain('The columns “Word” and “Translation” were not found.');
    expect(host.querySelector('dialog form')).toBeNull();
  });

  it('shows the file chosen last, even if an earlier one takes longer', async () => {
    const slow = new File([KASSA], 'slow.csv');
    let finish: (bytes: ArrayBuffer) => void = () => undefined;
    vi.spyOn(slow, 'arrayBuffer').mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const emptied = vi.spyOn(host.querySelector<HTMLInputElement>('input[type=file]')!, 'value', 'set');
    await choose(slow, new File(['Wort;Übersetzung\nTür;door\nTor;gate'], 'quick.csv'));
    finish(new TextEncoder().encode(KASSA).buffer);
    // Both files have been read to the end.
    await vi.waitFor(() => expect(emptied).toHaveBeenCalledTimes(2));
    await fixture.whenStable();
    expect(status()).toBe('quick.csv 2 words');
  });

  it('keeps the drawer open and says so when the browser has no room', async () => {
    await choose(new File([KASSA], 'kassa.csv'));
    const storage = full();
    await submit();
    storage.mockRestore();

    expect(text('dialog [role=alert]')).toContain('no room');
    expect(TestBed.inject(PlaylistsService).playlists()).toEqual([]);

    // That was about the list before.
    await choose(new File([KASSA], 'smaller.csv'));
    expect(text('dialog [role=alert]')).toBe('');
  });

  it('lets the same file be chosen again after it was corrected', async () => {
    const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
    const value = vi.spyOn(input, 'value', 'set');
    await choose(new File([KASSA], 'kassa.csv'));
    expect(value).toHaveBeenCalledWith('');
  });

  it('says so when the browser cannot read the file', async () => {
    const file = new File([KASSA], 'gone.csv');
    vi.spyOn(file, 'arrayBuffer').mockRejectedValue(new DOMException('gone', 'NotFoundError'));
    await choose(file);
    expect(status()).toMatch(/^gone\.csv ?This file is not a table in text form\.$/);
  });

  it('names the list itself when the name is left empty', async () => {
    await choose(new File([KASSA], 'kassa.csv'));
    const name = host.querySelector<HTMLInputElement>('#word-list-title')!;
    name.value = ' ';
    name.dispatchEvent(new Event('input'));
    await submit();
    expect(text('.playlists .panel__title')).toBe('New playlist');
  });

  it.each(['.playlists__load', '.playlists__create', '.playlists__actions .btn--ghost'])(
    'takes the good news away with the next step: %s',
    async (button) => {
      await choose(new File([KASSA], 'kassa.csv'));
      await submit();
      expect(text('.playlists__status')).toContain('List added');
      await press(button);
      expect(text('.playlists__status')).toBe('');
    }
  );

  it('does not let a held Enter press the button behind the drawer', () => {
    const hold = (repeat: boolean): boolean =>
      host.querySelector('.playlists__load')!.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, cancelable: true })
      );
    expect(hold(true)).toBe(false);
    expect(hold(false)).toBe(true);
  });

  it('says that there were no names of columns', async () => {
    await choose(new File(['Tür;door\nTor;gate'], 'app.csv'));
    expect(status()).toContain('the first row is taken as a word too');
  });

  it('counts a row with two remarks once, and lets only a long report scroll by itself', async () => {
    const row = (index: number): string => `w${index};x;t;?`;
    const file = (rows: number): File =>
      new File([['Wort;Artikel;Übersetzung;Österreichisch', ...Array.from({ length: rows }, (_, i) => row(i))].join('\n')], `${rows}.csv`);
    await choose(file(2));
    expect(status()).toContain('rows to check: 2');
    expect(host.querySelector('.word-list-import__list--long')).toBeNull();
    await choose(file(5));
    expect(host.querySelector('.word-list-import__list--long')?.getAttribute('tabindex')).toBe('0');
  });

  it('lets the direction of a translation follow its language, and workbooks be chosen', async () => {
    await choose(new File(['Wort;Übersetzung\nTür;باب.'], 'arabic.csv'));
    expect(host.querySelector('.word-list-import__words [dir=auto]')?.textContent).toBe('باب.');
    expect(host.querySelector<HTMLInputElement>('input[type=file]')?.accept).toContain('.xlsx');
  });

  it('warns about letters when it had to guess the encoding', async () => {
    const latin = [...'Wort;Übersetzung\nTür;door'].map((char) => char.charCodeAt(0));
    await choose(new File([new Uint8Array(latin)], 'old.csv'));
    expect(status()).toContain('This file is not UTF-8.');
    expect(host.querySelector('dialog .notice--warning')).not.toBeNull();
    expect(text('.word-list-import__words')).toContain('Tür');
  });
});

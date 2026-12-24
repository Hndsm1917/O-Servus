import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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

  async function choose(...files: File[]): Promise<void> {
    const input = host.querySelector<HTMLInputElement>('input[type=file]')!;
    for (const file of files) {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
    }
    // Reading is a promise that `whenStable` does not know about.
    await new Promise((resolve) => setTimeout(resolve, 20));
    await fixture.whenStable();
  }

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

    expect(status()).toBe('An der Kassa.csv 1 word · rows to check: 1');
    expect(text('.word-list-import__words')).toMatch(/Sackerl · bag Austrian ?Ein Sackerl, bitte\./);
    expect(text('dialog')).toContain('Row 3: skipped, the translation is missing');
    expect(text('dialog')).toContain('Columns that are not used: Notiz');
    expect(host.querySelector<HTMLInputElement>('#word-list-title')?.value).toBe('An der Kassa');
    expect(TestBed.inject(PlaylistsService).playlists()).toEqual([]);
    expect(await axeViolations(host)).toEqual([]);

    host.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    expect(host.querySelector('dialog')).toBeNull();
    expect(text('[role=status]')).toMatch(/^List added: An der Kassa ?1 word$/);
    expect(text('.playlists .panel__title')).toBe('An der Kassa');
    expect(TestBed.inject(PlaylistsService).ownWords()).toMatchObject([
      { term: 'Sackerl', example: 'Ein Sackerl, bitte.', isAustrian: true }
    ]);
  });

  it('explains a file it cannot use, and drops the words of the one before', async () => {
    await choose(new File([KASSA], 'kassa.csv'));
    await choose(new File(['Wort;Übersetzung\n"Tür;door'], 'broken.csv'));

    expect(status()).toBe('broken.csv A quotation mark is opened and never closed. Row 2.');
    expect(host.querySelector('dialog form')).toBeNull();
  });

  it('shows the file chosen last, even if an earlier one takes longer', async () => {
    const slow = new File([KASSA], 'slow.csv');
    vi.spyOn(slow, 'arrayBuffer').mockReturnValue(
      new Promise((resolve) => setTimeout(() => resolve(new TextEncoder().encode(KASSA).buffer), 10))
    );
    await choose(slow, new File(['Wort;Übersetzung\nTür;door\nTor;gate'], 'quick.csv'));
    expect(status()).toBe('quick.csv 2 words');
  });

  it('keeps the drawer open and says so when the browser has no room', async () => {
    await choose(new File([KASSA], 'kassa.csv'));
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    host.querySelector('dialog form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    await fixture.whenStable();
    setItem.mockRestore();

    expect(text('dialog [role=alert]')).toContain('no room');
    expect(TestBed.inject(PlaylistsService).playlists()).toEqual([]);
  });

  it('warns about letters when it had to guess the encoding', async () => {
    const latin = [...'Wort;Übersetzung\nTür;door'].map((char) => char.charCodeAt(0));
    await choose(new File([new Uint8Array(latin)], 'old.csv'));
    expect(text('dialog')).toContain('This file is not UTF-8.');
    expect(text('.word-list-import__words')).toContain('Tür');
  });
});

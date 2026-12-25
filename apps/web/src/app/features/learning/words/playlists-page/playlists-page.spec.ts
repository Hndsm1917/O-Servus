import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { OwnWord } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { provideLearningData } from '../../../../../testing/learning-data';
import { PlaylistsService } from '../playlists.service';
import { PlaylistsPage } from './playlists-page';

describe('PlaylistsPage', () => {
  let fixture: ComponentFixture<PlaylistsPage>;
  let host: HTMLElement;

  const press = async (selector: string): Promise<void> => {
    host.querySelector<HTMLButtonElement>(selector)?.click();
    await fixture.whenStable();
  };

  afterEach(() => vi.restoreAllMocks());

  beforeEach(async () => {
    localStorage.clear();
    stubDialog();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(PlaylistsPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should create a playlist and put the cursor into a new row on "+"', async () => {
    await press('.playlists__create');
    host
      .querySelector('dialog button')
      ?.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }));
    await fixture.whenStable();

    expect(document.activeElement?.getAttribute('aria-label')).toBe('Word');
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should save what is typed into a row', async () => {
    await press('.playlists__create');
    await press('.playlist-editor__section-head button');
    const cells = [...host.querySelectorAll<HTMLInputElement>('input.playlist-editor__cell')];
    for (const [index, value] of ['Sackerl', 'die Sackerl', 'bag'].entries()) {
      cells[index].value = value;
      cells[index].dispatchEvent(new Event('input'));
    }
    await press('dialog button');

    expect(host.querySelector('.panel__text')?.textContent).toContain('1 word');
  });

  describe('when the browser has no room', () => {
    const messages = (): (string | undefined)[] =>
      [...host.querySelectorAll('.notice--danger .notice__title')].map((title) => title.textContent?.trim());
    const full = (): { mockRestore: () => void } =>
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('full', 'QuotaExceededError');
      });

    it('should say in the editor and on the page that the word is not saved, until it is', async () => {
      await press('.playlists__create');
      await press('.playlist-editor__section-head button');
      const status = host.querySelector('dialog [role="status"]');
      expect(status?.textContent?.trim()).toBe('');

      const setItem = full();
      const term = host.querySelector<HTMLInputElement>('input.playlist-editor__cell')!;
      term.value = 'Regal';
      term.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      // The same element: a live region that arrives together with its text is not announced.
      expect(host.querySelector('dialog [role="status"]')).toBe(status);
      expect(status?.textContent).toContain('Your last changes are not saved.');
      expect(messages()).toHaveLength(2);
      // On a phone the advice would cover the row that is being typed.
      expect(status?.textContent).not.toContain('save your lists as files');
      expect(await axeViolations(host)).toEqual([]);
      setItem.mockRestore();

      term.value = 'Regal 7';
      term.dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(messages()).toEqual([]);
      expect(localStorage.getItem('o-servus-playlists')).toContain('Regal 7');
    }, AXE_PAGE_TIMEOUT);

    it('should go on saying it after the editor was closed', async () => {
      full();
      await press('.playlists__create');
      await press('dialog button');

      expect(host.querySelector('dialog')).toBeNull();
      expect(messages()).toEqual(['Your last changes are not saved.']);
      expect(host.querySelector('app-save-status')?.textContent).toContain('save your lists as files');
    });
  });

  it('should explain why words of the lexicon are not counted', async () => {
    expect(host.querySelector('.notice--warning')).toBeNull();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideLearningData({ 'data/lexicon.json': undefined })]
    });
    fixture = TestBed.createComponent(PlaylistsPage);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('.notice--warning')?.textContent).toContain('could not be loaded');
  });

  it('should lead straight to the training of a list, unless it is empty', async () => {
    const lists = TestBed.inject(PlaylistsService);
    const [full] = [lists.createPlaylist('Full'), lists.createPlaylist('Empty')];
    lists.addExistingWord(full, 'tram');
    await fixture.whenStable();

    const links = [...host.querySelectorAll<HTMLAnchorElement>('.playlists a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([`/learning/train/playlist/${full}`]);
    expect(links[0].getAttribute('aria-label')).toBe('Train: Full');
  });

  it('should show the article a word was saved with', async () => {
    await press('.playlists__create');
    await press('.playlist-editor__section-head button');
    const article = (): HTMLSelectElement => host.querySelector('select')!;
    expect(article().value).toBe('');
    article().value = 'das';
    article().dispatchEvent(new Event('change'));
    await press('dialog button');
    await press('.playlists__actions .btn--ghost');

    expect(article().value).toBe('das');
  });

  describe('with an example and the Austrian mark', () => {
    const field = (selector: string): HTMLInputElement => host.querySelector(selector)!;
    const type = async (selector: string, value: string): Promise<void> => {
      field(selector).value = value;
      field(selector).dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    const word = (): OwnWord => new PlaylistsService().ownWords()[0];

    beforeEach(async () => {
      const lists = TestBed.inject(PlaylistsService);
      const id = lists.createPlaylist('Kassa');
      lists.addOwnWord(id, { term: 'Sackerl', translation: 'bag' });
      lists.addOwnWord(id, { term: 'Kassa', translation: 'checkout' });
      lists.addExistingWord(id, 'tram');
      await fixture.whenStable();
      await press('.playlists__actions .btn--ghost');
    });

    it('should save them, and show them again', async () => {
      await press('.playlist-editor__more');
      await type('#word-example', 'Ein Sackerl, bitte.');
      await type('#word-example-translation', 'A bag, please.');
      field('.playlist-editor__details [type=checkbox]').click();
      await fixture.whenStable();
      expect(word()).toMatchObject({
        term: 'Sackerl',
        example: 'Ein Sackerl, bitte.',
        exampleTranslation: 'A bag, please.',
        isAustrian: true
      });

      await press('dialog button');
      await press('.playlists__actions .btn--ghost');
      await press('.playlist-editor__more');
      expect(field('#word-example').value).toBe('Ein Sackerl, bitte.');
      expect(field('#word-example-translation').value).toBe('A bag, please.');
      expect(field('.playlist-editor__details [type=checkbox]').checked).toBe(true);
      expect(await axeViolations(host)).toEqual([]);

      // Cleared fields are gone, not empty: the trainer would show an empty line.
      await type('#word-example', ' ');
      await type('#word-example-translation', '');
      field('.playlist-editor__details [type=checkbox]').click();
      expect(word()).toMatchObject({ example: null, exampleTranslation: null, isAustrian: false });
    }, AXE_PAGE_TIMEOUT);

    it('should open them for one word at a time, and only for own words', async () => {
      const buttons = [...host.querySelectorAll<HTMLButtonElement>('.playlist-editor__more')];
      expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
        'Example and Austrian mark: Sackerl',
        'Example and Austrian mark: Kassa'
      ]);
      const expanded = (): (string | null)[] => buttons.map((button) => button.getAttribute('aria-expanded'));

      buttons[0].click();
      buttons[1].click();
      await fixture.whenStable();
      expect(expanded()).toEqual(['false', 'true']);
      expect(host.querySelectorAll('.playlist-editor__details')).toHaveLength(1);
      expect(host.querySelector('.playlist-editor__details')?.getAttribute('aria-label')).toContain('Kassa');
      // Tab goes from the arrow into the fields, not to the button that removes the word.
      expect(buttons[1].nextElementSibling).toBe(host.querySelector('.playlist-editor__details'));

      buttons[1].click();
      await fixture.whenStable();
      expect(expanded()).toEqual(['false', 'false']);
      expect(host.querySelector('.playlist-editor__details')).toBeNull();
    });

    it('should not cut a long text that is pasted', async () => {
      await press('.playlist-editor__more');
      const row = host.querySelector('[data-row-id]')!;
      const fields = [...row.querySelectorAll<HTMLInputElement>('input[type=text]')];
      expect(fields.map((input) => input.maxLength)).toEqual([-1, -1, -1, -1, -1]);
      expect(fields.map((input) => input.lang)).toEqual(['de', 'de', '', 'de', '']);
    });

    it('should say that a translation needs its example', async () => {
      const hint = (): string | undefined => host.querySelector('#word-example-hint')?.textContent?.trim();
      await press('.playlist-editor__more');
      expect(hint()).toBeUndefined();
      await type('#word-example-translation', 'A bag, please.');
      expect(hint()).toBe('Without an example the trainer does not show this translation.');
      expect(field('#word-example-translation').getAttribute('aria-describedby')).toBe('word-example-hint');
      expect(await axeViolations(host)).toEqual([]);
      await type('#word-example', 'Ein Sackerl, bitte.');
      expect(hint()).toBeUndefined();
      expect(field('#word-example-translation').hasAttribute('aria-describedby')).toBe(false);
    }, AXE_PAGE_TIMEOUT);

    it('should add a row on "+" from the checkbox, but not while somebody types', async () => {
      const plus = async (selector: string): Promise<number> => {
        field(selector).dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true, cancelable: true }));
        await fixture.whenStable();
        return host.querySelectorAll('[data-row-id]').length;
      };
      await press('.playlist-editor__more');
      expect(await plus('#word-example')).toBe(3);
      expect(await plus('.playlist-editor__row select')).toBe(3);
      expect(await plus('.playlist-editor__details [type=checkbox]')).toBe(4);
    });
  });

  it('should drop the drawer with a deleted playlist and keep focus on the page', async () => {
    stubDialog({ reportsClose: false });
    await press('.playlists__create');
    await press('.playlist-editor__delete');

    expect(host.querySelector('dialog')).toBeNull();
    expect(host.querySelector('.panel')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('h1'));
  });

  it('should keep focus in the drawer when the pressed button goes away', async () => {
    await press('.playlists__create');
    const search = host.querySelector<HTMLInputElement>('#dict-search')!;
    search.value = 'tram';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await press('.playlist-editor__suggestion');

    expect(host.querySelectorAll('.playlist-editor__remove')).toHaveLength(1);
    expect(document.activeElement).toBe(search);

    await press('.playlist-editor__remove');

    expect(host.querySelector('.playlist-editor__remove')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('.playlist-editor__heading'));
  });

  it('should say that the open list was deleted in another tab, and keep focus', async () => {
    await press('.playlists__create');
    localStorage.setItem('o-servus-playlists', '{"version":1,"ownWords":[],"playlists":[]}');
    window.dispatchEvent(new StorageEvent('storage', { key: 'o-servus-playlists' }));
    await fixture.whenStable();

    expect(document.activeElement?.textContent).toBe('This playlist was deleted in another tab.');
    expect(host.querySelector('dialog input')).toBeNull();
    await press('dialog button');
    expect(host.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('h1'));
  });

  describe('saving a list as a file', () => {
    const files: { name: string; blob: Blob }[] = [];
    const saveAs = async (list: number): Promise<void> => {
      host.querySelectorAll<HTMLButtonElement>('.playlists__save')[list].click();
      await fixture.whenStable();
    };
    const status = (): string =>
      host.querySelector('.playlists__status')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

    beforeEach(() => {
      files.length = 0;
      const blobs: Blob[] = [];
      vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL: (blob: Blob) => `blob:${blobs.push(blob)}`, revokeObjectURL: vi.fn() }));
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        files.push({ name: this.download, blob: blobs[blobs.length - 1] });
      });
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it('should write every row of that list and of no other', async () => {
      const lists = TestBed.inject(PlaylistsService);
      const id = lists.createPlaylist('Lager 1/2');
      lists.addOwnWord(id, { term: 'Tür', translation: 'door' });
      lists.addOwnWord(id, { term: 'Tor' });
      lists.addOwnWord(id);
      lists.addExistingWord(id, 'tram');
      lists.addOwnWord(lists.createPlaylist('Other'), { term: 'Weg', translation: 'way' });
      await fixture.whenStable();

      await saveAs(0);

      expect(files.map(({ name }) => name)).toEqual(['Lager 1 2.csv']);
      // `Blob.text()` takes the mark for UTF-8 off, as every reader does.
      expect((await files[0].blob.text()).replace('\ufeff', '').split('\r\n')).toEqual([
        'Word;Article;Plural;Translation;Example;Example translation;Austrian',
        'Tür;;;door;;;',
        'Tor;;;;;;',
        'Straßenbahn;die;die Straßenbahnen;tram;Die Straßenbahn kommt.;The tram is coming.;',
        ''
      ]);
      // Loading the file gives two words. The row that nobody has filled in is no loss.
      expect(status()).toMatch(/^File created: Lager 1 2\.csv 2 words Rows .* cannot be loaded again, .*: 1$/);
      expect(host.querySelector('.playlists__status .notice--warning')).not.toBeNull();
      expect(host.querySelector('.playlists__save')?.getAttribute('aria-label')).toBe('Save as file: Lager 1/2');
    });

    it('should say that all is well only if the file gives the same words again', async () => {
      const lists = TestBed.inject(PlaylistsService);
      const id = lists.createPlaylist('Kassa');
      lists.addOwnWord(id, { term: 'die Eltern', translation: 'parents' });
      await fixture.whenStable();
      await saveAs(0);
      expect(status()).toBe('File created: Kassa.csv 1 word');
      expect(host.querySelector('.playlists__status .notice--success')).not.toBeNull();

      lists.addOwnWord(id, { term: 'ü'.repeat(121), translation: 'long' });
      await fixture.whenStable();
      await saveAs(0);
      expect(status()).toMatch(/1 word Rows .*: 1$/);
    });

    it('should say why a file is too large to be loaded again', async () => {
      const drafts = Array.from({ length: 2001 }, (_, n) => ({ term: `Wort ${n}`, translation: 'word', article: null, plural: null }));
      TestBed.inject(PlaylistsService).addList('Big', drafts);
      await fixture.whenStable();
      await saveAs(0);
      expect(status()).toBe(
        'File created: Big.csv 2001 words Everything is in the file, but it cannot be loaded here again. ' +
          'The file has more than 2000 words. Split it into several lists.'
      );
      expect((await files[0].blob.text()).split('\r\n')).toHaveLength(2003);
    });

    it('should say how many words are missing, and say it again on the next press', async () => {
      const lists = TestBed.inject(PlaylistsService);
      const id = lists.createPlaylist('Old');
      lists.addExistingWord(id, 'bag');
      lists.addExistingWord(id, 'no-longer-in-the-lexicon');
      await fixture.whenStable();

      await saveAs(0);
      expect(status()).toMatch(/^File created: Old\.csv 1 word .*not in the file: 1$/);
      const first = host.querySelector('.playlists__status .notice--warning');
      expect(first).not.toBeNull();
      await saveAs(0);
      expect(host.querySelector('.playlists__status .notice--warning')).not.toBe(first);

      await press('.playlists__load');
      expect(status()).toBe('');
    });

    it('should offer no file for a list without words', async () => {
      TestBed.inject(PlaylistsService).createPlaylist('Empty');
      await fixture.whenStable();
      expect(host.querySelector('.panel')).not.toBeNull();
      expect(host.querySelector('.playlists__save')).toBeNull();
    });
  });
});

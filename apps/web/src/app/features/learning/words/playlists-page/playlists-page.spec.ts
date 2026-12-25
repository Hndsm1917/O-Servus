import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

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
      expect(status()).toBe('File created: Lager 1 2.csv 3 words');
      expect(host.querySelector('.playlists__save')?.getAttribute('aria-label')).toBe('Save as file: Lager 1/2');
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

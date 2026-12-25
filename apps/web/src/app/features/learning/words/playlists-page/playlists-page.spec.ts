import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { provideLearningData } from '../../../../../testing/learning-data';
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
});

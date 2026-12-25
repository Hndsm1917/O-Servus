import { TestBed } from '@angular/core/testing';
import { isComplete } from '@o-servus/shared';

import { fillStorage } from '../../../../testing/full-storage';
import { type OwnWordDraft, PlaylistsService } from './playlists.service';
import { readWordList } from './word-list-file';

describe('PlaylistsService', () => {
  let service: PlaylistsService;
  const semmel: OwnWordDraft = {
    term: 'Semmel',
    article: 'die',
    plural: 'die Semmeln',
    translation: 'bread roll',
    example: 'Eine Semmel, bitte.',
    exampleTranslation: 'A roll, please.',
    isAustrian: true
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(PlaylistsService);
  });

  it('creates a playlist and adds a hand-written word to it', () => {
    const id = service.createPlaylist('Из сериала');
    service.addOwnWord(id, { term: 'Ausrede', translation: 'отговорка', article: 'die', plural: 'die Ausreden' });

    const list = service.playlist(id);
    expect(list?.title).toBe('Из сериала');
    expect(list?.wordIds.length).toBe(1);
    expect(service.ownWords()[0].term).toBe('Ausrede');
  });

  it('keeps a blank row so it can be filled in, but marks it incomplete', () => {
    const id = service.createPlaylist('Test');
    const wordId = service.addOwnWord(id);

    expect(service.playlist(id)?.wordIds).toEqual([wordId]);
    expect(isComplete(service.ownWords()[0])).toBe(false);

    service.updateOwnWord(wordId, { term: 'Tisch' });
    expect(isComplete(service.ownWords()[0])).toBe(false);

    service.updateOwnWord(wordId, { translation: 'стол' });
    expect(isComplete(service.ownWords()[0])).toBe(true);
  });

  it('merges one field at a time without clearing the others', () => {
    const id = service.createPlaylist('Test');
    const wordId = service.addOwnWord(id, { term: 'Tag', translation: 'день', article: 'der', plural: 'die Tage' });

    service.updateOwnWord(wordId, { translation: 'сутки' });

    const word = service.ownWords()[0];
    expect(word.term).toBe('Tag');
    expect(word.article).toBe('der');
    expect(word.plural).toBe('die Tage');
    expect(word.translation).toBe('сутки');
  });

  it('adds a dictionary word once, however many times it is asked', () => {
    const id = service.createPlaylist('Test');
    service.addExistingWord(id, 'course-word');
    service.addExistingWord(id, 'course-word');

    expect(service.playlist(id)?.wordIds).toEqual(['course-word']);
  });

  it('drops an own word once nothing references it any more', () => {
    const id = service.createPlaylist('Test');
    service.addOwnWord(id, { term: 'Tag', translation: 'день', article: 'der', plural: 'die Tage' });
    const wordId = service.ownWords()[0].id;

    service.removeWord(id, wordId);

    expect(service.ownWords().length).toBe(0);
  });

  it('survives a reload through localStorage', () => {
    const id = service.createPlaylist('Работа');
    service.addOwnWord(id, { term: 'Termin', translation: 'встреча', article: 'der', plural: null });

    const reloaded = new PlaylistsService();
    expect(reloaded.playlists()[0].title).toBe('Работа');
    expect(reloaded.ownWords()[0].term).toBe('Termin');
  });

  it('takes a whole list at once and leaves the others alone', () => {
    const old = service.createPlaylist('Old');
    service.addOwnWord(old, { term: 'Tag', translation: 'day' });

    expect(service.addList(' Backstube ', [semmel])).toBe(true);

    const [first, second] = service.playlists();
    expect(first).toMatchObject({ id: old, title: 'Old' });
    expect(second.title).toBe('Backstube');
    const reloaded = new PlaylistsService().ownWords();
    expect(reloaded).toHaveLength(2);
    expect(reloaded.find(({ id }) => id === second.wordIds[0])).toMatchObject(semmel);
  });

  it('keeps the lists of another tab, whichever of the two writes', () => {
    const other = new PlaylistsService();
    const mine = service.createPlaylist('Mine');
    const theirs = other.createPlaylist('Theirs');
    expect(service.addList('From a file', [semmel])).toBe(true);
    other.renamePlaylist(mine, 'Renamed');
    service.addOwnWord(theirs, { term: 'Tag' });
    other.addExistingWord(mine, 'course-word');
    service.updateOwnWord(service.ownWords()[0].id, { translation: 'roll' });

    const stored = new PlaylistsService();
    expect(stored.playlists().map(({ title, wordIds }) => [title, wordIds.length])).toEqual([
      ['Renamed', 1],
      ['Theirs', 1],
      ['From a file', 1]
    ]);
    expect(stored.ownWords().map(({ term, translation }) => [term, translation])).toEqual([
      ['Semmel', 'roll'],
      ['Tag', '']
    ]);
    other.deletePlaylist(theirs);
    expect(new PlaylistsService().playlists()).toHaveLength(2);
    expect(new PlaylistsService().ownWords()).toHaveLength(1);
  });

  it('does not lose new words when another tab makes the room they needed', () => {
    const old = service.createPlaylist('Old');
    const other = new PlaylistsService();
    const { makeRoom } = fillStorage();
    const mine = service.createPlaylist('Mine');
    const word = service.addOwnWord(mine);
    service.updateOwnWord(word, { term: 'Regal', translation: 'shelf' });
    makeRoom();

    other.deletePlaylist(old);
    window.dispatchEvent(new StorageEvent('storage', { key: 'o-servus-playlists' }));
    for (const lists of [service, new PlaylistsService()]) {
      expect(lists.playlists().map(({ title }) => title)).toEqual(['Mine']);
      expect(lists.ownWords()).toMatchObject([{ term: 'Regal', translation: 'shelf' }]);
    }
  });

  it('does not bring back an old document when there is no room for a list', () => {
    const other = new PlaylistsService();
    service.createPlaylist('Mine');
    other.createPlaylist('Theirs');
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(service.addList('Too big', [semmel])).toBe(false);
    setItem.mockRestore();
    expect(new PlaylistsService().playlists().map(({ title }) => title)).toEqual(['Mine', 'Theirs']);
  });

  it('keeps the example and the Austrian mark when another field is changed', () => {
    service.addList('Backstube', [semmel]);
    service.updateOwnWord(service.ownWords()[0].id, { translation: 'roll' });
    expect(service.ownWords()[0]).toMatchObject({ ...semmel, translation: 'roll' });
  });

  it('opens a document that was stored before words had examples', () => {
    const word = { id: 'own-1', term: 'Tag', translation: 'day', article: 'der', plural: 'die Tage', createdAt: '2026-12-01' };
    const list = { id: 'pl-1', title: 'Old', wordIds: ['own-1'], createdAt: '2026-12-01' };
    localStorage.setItem('o-servus-playlists', JSON.stringify({ version: 1, ownWords: [word], playlists: [list] }));
    const reloaded = new PlaylistsService();
    reloaded.addList('Backstube', [semmel]);
    expect(reloaded.playlists()[0]).toEqual(list);
    expect(reloaded.ownWords()[0]).toEqual(word);
  });

  it('adds nothing when the browser has no room for the list', () => {
    service.createPlaylist('Old');
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(service.addList('Backstube', [semmel])).toBe(false);
    setItem.mockRestore();
    expect(service.playlists().map(({ title }) => title)).toEqual(['Old']);
    expect(new PlaylistsService().playlists()).toHaveLength(1);
  });

  it('stores a document that can be loaded as a file', () => {
    service.addList('Backstube', [semmel]);
    const file = readWordList(new TextEncoder().encode(localStorage.getItem('o-servus-playlists')!).buffer);
    expect(file).toEqual({ words: [semmel], problems: [], skipped: 0, unused: [], named: true, guessedEncoding: false });
  });
});

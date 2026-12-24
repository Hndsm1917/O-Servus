import { TestBed } from '@angular/core/testing';
import { isComplete } from '@o-servus/shared';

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

  it('adds nothing when the browser has no room for the list', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    expect(service.addList('Backstube', [semmel])).toBe(false);
    expect(service.playlists()).toEqual([]);
    setItem.mockRestore();
  });

  it('exports a document that can be loaded as a file', () => {
    service.addList('Backstube', [semmel]);
    const file = readWordList(new TextEncoder().encode(service.exportJson()).buffer);
    expect(file).toEqual({ words: [semmel], problems: [], unused: [], guessedEncoding: false });
  });
});

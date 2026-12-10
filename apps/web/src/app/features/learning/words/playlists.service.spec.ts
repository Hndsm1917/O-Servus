import { TestBed } from '@angular/core/testing';

import { isComplete } from './models/playlist.model';
import { PlaylistsService } from './playlists.service';

describe('PlaylistsService', () => {
  let service: PlaylistsService;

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
    service.addExistingWord(id, 'notion-uuid');
    service.addExistingWord(id, 'notion-uuid');

    expect(service.playlist(id)?.wordIds).toEqual(['notion-uuid']);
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

  it('round-trips through export and import', () => {
    const id = service.createPlaylist('Экспорт');
    service.addOwnWord(id, { term: 'Haus', translation: 'дом', article: 'das', plural: 'die Häuser' });
    const json = service.exportJson();

    localStorage.clear();
    const fresh = new PlaylistsService();
    expect(fresh.importJson(json)).toBe(true);
    expect(fresh.playlists()[0].title).toBe('Экспорт');
    expect(fresh.ownWords()[0].plural).toBe('die Häuser');
  });

  it('refuses JSON that is not a playlists document', () => {
    expect(service.importJson('{"version":9}')).toBe(false);
    expect(service.importJson('not json')).toBe(false);
  });
});

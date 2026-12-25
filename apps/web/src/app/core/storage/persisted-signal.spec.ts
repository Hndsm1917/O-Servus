import { TestBed } from '@angular/core/testing';
import { effect, type WritableSignal } from '@angular/core';

import { type PersistedSignal, persistedSignal, storageCodecs } from './persisted-signal';

const KEY = 'o-servus-test-value';

describe('persistedSignal', () => {
  const create = (): PersistedSignal<ReadonlySet<string>> =>
    TestBed.runInInjectionContext(() =>
      persistedSignal<ReadonlySet<string>>(KEY, {
        fallback: new Set<string>(),
        ...storageCodecs.stringSet
      })
    );

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('starts with the fallback when nothing is stored', () => {
    expect(create()().size).toBe(0);
  });

  it('reads a previously stored value once', () => {
    localStorage.setItem(KEY, JSON.stringify(['a', 'b']));

    expect([...create()()]).toEqual(['a', 'b']);
  });

  it('writes synchronously on set and update', () => {
    const state = create();

    state.set(new Set(['a']));
    expect(localStorage.getItem(KEY)).toBe('["a"]');

    state.update((current) => new Set([...current, 'b']));
    expect(localStorage.getItem(KEY)).toBe('["a","b"]');
    expect([...state()]).toEqual(['a', 'b']);
  });

  it('falls back on corrupt or wrongly shaped data', () => {
    localStorage.setItem(KEY, '{not json');
    expect(create()().size).toBe(0);

    localStorage.setItem(KEY, '{"a":1}');
    expect(create()().size).toBe(0);
  });

  it('drops non-string entries from a stored set', () => {
    localStorage.setItem(KEY, JSON.stringify(['a', 1, null]));

    expect([...create()()]).toEqual(['a']);
  });

  it('survives a throwing localStorage and keeps state in memory', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    const state = create();
    expect(state().size).toBe(0);

    expect(() => state.set(new Set(['a']))).not.toThrow();
    expect([...state()]).toEqual(['a']);
  });

  it('says that a change is only in memory, until the next one saves both', () => {
    const state = create();
    expect(state.saved()).toBe(true);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    state.set(new Set(['a']));
    expect(state.saved()).toBe(false);

    setItem.mockRestore();
    state.update((items) => new Set([...items, 'b']));
    expect(state.saved()).toBe(true);
    expect(localStorage.getItem(KEY)).toBe('["a","b"]');
  });

  it('restricts string values to the allowed list with oneOf', () => {
    const codec = storageCodecs.oneOf(['light', 'dark'] as const);

    expect(codec.parse('dark')).toBe('dark');
    expect(codec.parse('sepia')).toBeUndefined();

    localStorage.setItem(KEY, 'sepia');
    const state = TestBed.runInInjectionContext(() =>
      persistedSignal<'light' | 'dark'>(KEY, { fallback: 'light', ...codec })
    );
    expect(state()).toBe('light');
  });

  it('does not track the signal when update runs inside an effect', () => {
    const state = create();
    let runs = 0;

    TestBed.runInInjectionContext(() =>
      effect(() => {
        runs++;
        // Past a small cap the updater returns the same value, so a tracking
        // regression fails the assertion below instead of looping forever.
        state.update((current) => (runs > 3 ? current : new Set([...current, 'a'])));
      })
    );
    TestBed.tick();
    TestBed.tick();

    expect(runs).toBe(1);
    expect([...state()]).toEqual(['a']);
  });

  describe('shared between tabs', () => {
    const open = (): WritableSignal<ReadonlySet<string>> =>
      persistedSignal<ReadonlySet<string>>(KEY, {
        fallback: new Set<string>(),
        ...storageCodecs.stringSet,
        shared: true
      });
    const add = (state: WritableSignal<ReadonlySet<string>>, item: string): void =>
      state.update((items) => new Set([...items, item]));
    const tell = (key: string | null): boolean => window.dispatchEvent(new StorageEvent('storage', { key }));

    it('adds to what another tab has stored in the meantime', () => {
      const [first, second] = [open(), open()];
      add(first, 'a');
      add(second, 'b');
      add(first, 'c');
      expect([...first()]).toEqual(['a', 'b', 'c']);
      expect(localStorage.getItem(KEY)).toBe('["a","b","c"]');
    });

    it('follows a change of another tab as soon as the browser reports it', () => {
      const [first, second] = [open(), open()];
      add(first, 'a');
      tell('o-servus-other');
      expect(second().size).toBe(0);
      tell(KEY);
      expect([...second()]).toEqual(['a']);
    });

    it('keeps what it has when the storage is emptied, damaged or full', () => {
      const state = open();
      add(state, 'a');
      localStorage.clear();
      tell(KEY);
      add(state, 'b');
      localStorage.setItem(KEY, '{not json');
      tell(KEY);
      expect([...state()]).toEqual(['a', 'b']);

      add(state, 'c');
      const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota');
      });
      add(state, 'd');
      add(state, 'e');
      setItem.mockRestore();
      expect([...state()]).toEqual(['a', 'b', 'c', 'd', 'e']);
    });
  });
});

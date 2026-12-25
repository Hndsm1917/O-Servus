import { TestBed } from '@angular/core/testing';
import type { Word } from '@o-servus/shared';

import { fillStorage } from '../../../../testing/full-storage';
import { WordsProgressService } from './words-progress.service';

describe('WordsProgressService', () => {
  const KEY = 'o-servus-words-repetition-';
  const create = (): WordsProgressService => {
    TestBed.resetTestingModule();
    return TestBed.inject(WordsProgressService);
  };
  const ids = (set: ReadonlySet<string>): string[] => [...set].sort();
  const words = (...list: string[]): Word[] => list.map((id) => ({ id }) as Word);
  /** Another day, and the learner looks at the page again. */
  const goTo = (month: number, day: number, hour = 12): void => {
    vi.setSystemTime(new Date(2026, month - 1, day, hour));
    document.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 1, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('tracks words per mode', () => {
    const service = create();
    service.markKnown('gender', 'w1');
    service.markMissed('translation', 'w1');

    expect(service.known('gender')().has('w1')).toBe(true);
    expect(service.known('plural')().has('w1')).toBe(false);
    expect(service.missed('translation')().has('w1')).toBe(true);
    expect(service.known('translation')().has('w1')).toBe(false);
  });

  it('brings a known word back on its day, and it stays known until a mistake', () => {
    const service = create();
    service.markKnown('gender', 'w1');
    expect(ids(service.resting('gender')())).toEqual(['w1']);
    expect(service.due('gender')().size).toBe(0);

    goTo(12, 2);
    expect(ids(service.due('gender')())).toEqual(['w1']);
    expect(service.resting('gender')().size).toBe(0);
    expect(service.known('gender')().has('w1')).toBe(true);

    service.markMissed('gender', 'w1');
    expect(service.known('gender')().has('w1')).toBe(false);
    expect(ids(service.missed('gender')())).toEqual(['w1']);

    service.markKnown('gender', 'w1');
    expect(service.missed('gender')().size).toBe(0);
    expect(service.daysToNext('gender', words('w1'))).toBe(1);
  });

  it('repeats a mistake until it was right, today as well as on the days after', () => {
    const service = create();
    service.markMissed('gender', 'w1');
    expect(ids(service.due('gender')())).toEqual(['w1']);

    goTo(12, 2);
    expect(ids(service.due('gender')())).toEqual(['w1']);
    service.markKnown('gender', 'w1');
    expect(service.due('gender')().size).toBe(0);
  });

  it('knows the day of the first word that comes back', () => {
    const service = create();
    service.markKnown('gender', 'w1');
    goTo(12, 2);
    service.markKnown('gender', 'w1');
    service.markKnown('gender', 'w2');

    expect(service.daysToNext('gender', words('w1', 'w2', 'new'))).toBe(1);
    expect(service.daysToNext('gender', words('w1'))).toBe(3);
    expect(service.daysToNext('gender', words('new'))).toBeNull();
  });

  it('uses the day of the answer, also when the page stayed open and was never left', () => {
    const service = create();
    vi.setSystemTime(new Date(2026, 11, 2, 12));
    service.markKnown('gender', 'w1');

    expect(service.today()).toBe('2026-12-02');
    expect(JSON.parse(localStorage.getItem(KEY + 'gender')!)).toEqual({ w1: { step: 1, due: '2026-12-03' } });
  });

  it('notices the new day by itself when nobody touches the page', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval'], now: new Date(2026, 11, 2, 3, 59, 30) });
    const service = create();
    expect(service.today()).toBe('2026-12-01');

    vi.advanceTimersByTime(60_000);
    expect(service.today()).toBe('2026-12-02');
  });

  it('restores stored progress and starts empty on corrupt data', () => {
    localStorage.setItem(KEY + 'gender', '{"w1":{"step":2,"due":"2026-12-04"}}');
    localStorage.setItem(KEY + 'plural', 'oops');
    const service = create();

    expect(service.known('gender')().size).toBe(1);
    expect(service.known('plural')().size).toBe(0);
  });

  it('makes only the given words of one mode new again', () => {
    const service = create();
    for (const id of ['w1', 'w2']) service.markKnown('gender', id);
    service.markKnown('plural', 'w1');
    service.reset('gender', ['w1']);

    expect(ids(service.known('gender')())).toEqual(['w2']);
    expect(ids(service.known('plural')())).toEqual(['w1']);
  });

  it('saves answers that found no room with the next one, whatever its mode', () => {
    const [here, there] = [create(), create()];
    const { makeRoom } = fillStorage();
    here.markKnown('plural', 'w1');
    here.markMissed('plural', 'w2');
    makeRoom();

    // Without a report from the browser: the next answer finds what the other tab stored.
    there.markKnown('plural', 'w3');
    here.markKnown('gender', 'w1');
    expect(ids(here.known('plural')())).toEqual(['w1', 'w3']);
    expect(Object.keys(JSON.parse(localStorage.getItem(KEY + 'plural')!)).sort()).toEqual(['w1', 'w2', 'w3']);
  });

  it('adds to what another tab has stored, and follows it', () => {
    const [here, there] = [create(), create()];
    here.markKnown('gender', 'w1');
    there.markKnown('gender', 'w2');
    expect(Object.keys(JSON.parse(localStorage.getItem(KEY + 'gender')!)).sort()).toEqual(['w1', 'w2']);

    window.dispatchEvent(new StorageEvent('storage', { key: KEY + 'gender' }));
    expect(ids(here.known('gender')())).toEqual(['w1', 'w2']);
  });
});

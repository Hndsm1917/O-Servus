import { TestBed } from '@angular/core/testing';

import { UnitsProgressService } from './units-progress.service';

const STORAGE_KEY = 'o-servus-exercise-progress-en';

describe('UnitsProgressService', () => {
  const create = (): UnitsProgressService => {
    TestBed.resetTestingModule();
    return TestBed.inject(UnitsProgressService);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('starts empty', () => {
    const service = create();

    expect(service.completed().size).toBe(0);
    expect(service.isCompleted('ex-1')).toBe(false);
  });

  it('marks an exercise completed and persists it', () => {
    const service = create();

    service.markCompleted('ex-1');

    expect(service.isCompleted('ex-1')).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual(['ex-1']);
  });

  it('keeps the same set when an exercise is already completed', () => {
    const service = create();
    service.markCompleted('ex-1');
    const before = service.completed();

    service.markCompleted('ex-1');

    expect(service.completed()).toBe(before);
  });

  it('restores progress stored by an earlier session', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(['ex-1', 'ex-2']));

    expect(create().isCompleted('ex-2')).toBe(true);
  });

  it('resets only the given exercises', () => {
    const service = create();
    service.markCompleted('ex-1');
    service.markCompleted('ex-2');

    service.reset(['ex-1']);

    expect(service.isCompleted('ex-1')).toBe(false);
    expect(service.isCompleted('ex-2')).toBe(true);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')).toEqual(['ex-2']);
  });

  it('does not throw when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const service = create();

    expect(() => service.markCompleted('ex-1')).not.toThrow();
    expect(service.isCompleted('ex-1')).toBe(true);
  });
});

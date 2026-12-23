import { TestBed } from '@angular/core/testing';

import { UserLevelService } from './user-level.service';

const STORAGE_KEY = 'o-servus-user-level';

describe('UserLevelService', () => {
  const create = (): UserLevelService => {
    TestBed.resetTestingModule();
    return TestBed.inject(UserLevelService);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('defaults to A2', () => {
    expect(create().level()).toBe('A2');
  });

  it('restores a stored level', () => {
    localStorage.setItem(STORAGE_KEY, 'B1');

    expect(create().level()).toBe('B1');
  });

  it('ignores an unknown stored level', () => {
    localStorage.setItem(STORAGE_KEY, 'Z9');

    expect(create().level()).toBe('A2');
  });

  it('stores the level it is set to', () => {
    const service = create();

    service.setLevel('C1');

    expect(service.level()).toBe('C1');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('C1');
  });

  it('keeps the level in memory when storage throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const service = create();

    expect(() => service.setLevel('B2')).not.toThrow();
    expect(service.level()).toBe('B2');
  });
});

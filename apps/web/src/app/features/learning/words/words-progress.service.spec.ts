import { TestBed } from '@angular/core/testing';

import { WordsProgressService } from './words-progress.service';

describe('WordsProgressService', () => {
  const create = (): WordsProgressService => {
    TestBed.resetTestingModule();
    return TestBed.inject(WordsProgressService);
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('tracks known words per mode', () => {
    const service = create();

    service.markKnown('gender', 'w1');

    expect(service.known('gender')().has('w1')).toBe(true);
    expect(service.known('plural')().has('w1')).toBe(false);
  });

  it('keeps known and missed lists separate', () => {
    const service = create();

    service.markMissed('translation', 'w1');

    expect(service.missed('translation')().has('w1')).toBe(true);
    expect(service.known('translation')().has('w1')).toBe(false);
  });

  it('persists under the existing storage keys as JSON arrays', () => {
    const service = create();

    service.markKnown('translation', 'w1');
    service.markMissed('plural', 'w2');

    expect(localStorage.getItem('o-servus-words-known-translation')).toBe('["w1"]');
    expect(localStorage.getItem('o-servus-words-missed-plural')).toBe('["w2"]');
  });

  it('restores stored progress', () => {
    localStorage.setItem('o-servus-words-known-gender', '["w1","w2"]');

    expect(create().known('gender')().size).toBe(2);
  });

  it('ignores a duplicate mark', () => {
    const service = create();
    service.markKnown('gender', 'w1');
    const before = service.known('gender')();

    service.markKnown('gender', 'w1');

    expect(service.known('gender')()).toBe(before);
  });

  it('resets known words of one mode and leaves the others', () => {
    const service = create();
    service.markKnown('gender', 'w1');
    service.markKnown('plural', 'w1');
    service.markMissed('gender', 'w1');

    service.reset('gender');

    expect(service.known('gender')().size).toBe(0);
    expect(service.known('plural')().size).toBe(1);
    expect(service.missed('gender')().has('w1')).toBe(true);
    expect(localStorage.getItem('o-servus-words-known-gender')).toBe('[]');
  });

  it('starts empty on corrupt stored data', () => {
    localStorage.setItem('o-servus-words-known-gender', 'oops');

    expect(create().known('gender')().size).toBe(0);
  });
});

import { TestBed } from '@angular/core/testing';

import { provideLearningData } from '../../../../testing/learning-data';
import { fillStorage } from '../../../../testing/full-storage';
import { appConfig } from '../../../app.config';
import { allSaved } from '../../../core/storage';
import { takeOverOldProgress } from './old-progress';
import { rests } from './repetition';
import { WordsProgressService } from './words-progress.service';

describe('takeOverOldProgress', () => {
  const takeOver = (): void => TestBed.runInInjectionContext(takeOverOldProgress);
  const stored = (mode: string): Record<string, { step: number; due: string }> =>
    JSON.parse(localStorage.getItem(`o-servus-words-repetition-${mode}`) ?? '{}');

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 28, 12) });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('keeps known words known, brings them back during the week, and mistakes today', () => {
    const known = Array.from({ length: 15 }, (_, index) => `w${index}`);
    localStorage.setItem('o-servus-words-known-translation', JSON.stringify(known));
    // Once wrong and learned since then: that is a known word.
    localStorage.setItem('o-servus-words-missed-translation', '["w0","hard"]');
    localStorage.setItem('o-servus-words-missed-gender', '["w1"]');
    takeOver();

    const words = stored('translation');
    expect(Object.keys(words)).toHaveLength(16);
    expect(words['w0']).toEqual({ step: 1, due: '2026-12-29' });
    expect(words['w2']).toEqual({ step: 2, due: '2026-12-31' });
    expect(words['w6']).toEqual({ step: 3, due: '2027-01-04' });
    // Nothing is due on the first day but the mistake.
    expect(Object.keys(words).filter((id) => !rests(words[id], '2026-12-28'))).toEqual(['hard']);
    expect(Object.values(words).filter(({ due }) => due === '2026-12-29')).toHaveLength(3);
    expect(words['hard']).toEqual({ step: 0, due: '2026-12-28' });
    expect(stored('gender')).toEqual({ w1: { step: 0, due: '2026-12-28' } });
    expect(Object.keys(localStorage).sort()).toEqual([
      'o-servus-words-repetition-gender',
      'o-servus-words-repetition-translation'
    ]);
  });

  it('happens when the app starts, before anything reads the progress', () => {
    localStorage.setItem('o-servus-words-known-gender', '["w1"]');
    TestBed.configureTestingModule({ providers: [...appConfig.providers, provideLearningData()] });

    expect(TestBed.inject(WordsProgressService).known('gender')().has('w1')).toBe(true);
    expect(localStorage.getItem('o-servus-words-known-gender')).toBeNull();
  });

  it('does not overwrite what was answered since', () => {
    localStorage.setItem('o-servus-words-repetition-plural', '{"w1":{"step":4,"due":"2027-01-10"}}');
    localStorage.setItem('o-servus-words-known-plural', '["w1","w2"]');
    takeOver();

    expect(stored('plural')).toEqual({
      w1: { step: 4, due: '2027-01-10' },
      w2: { step: 2, due: '2026-12-30' }
    });
  });

  it('leaves the old entries alone when there is no room for the new one', () => {
    localStorage.setItem('o-servus-words-known-gender', '["w1"]');
    fillStorage();
    takeOver();

    expect(localStorage.getItem('o-servus-words-known-gender')).toBe('["w1"]');
    // The learner still sees what they know, and that it is not saved.
    expect(TestBed.inject(WordsProgressService).known('gender')().has('w1')).toBe(true);
    expect(allSaved()).toBe(false);
  });

  it.each(['oops', '{}', 'null'])('is not stopped by %s, and writes nothing without old progress', (broken) => {
    localStorage.setItem('o-servus-words-known-gender', broken);
    takeOver();

    expect(localStorage.getItem('o-servus-words-repetition-gender')).toBeNull();
  });
});

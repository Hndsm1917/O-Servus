import { addDays, answered, daysBetween, learningDay, type Repetition, repetitionsCodec, rests } from './repetition';

describe('repetition', () => {
  const TODAY = '2026-12-28';

  it('brings a word back after 1, 3, 7, 14 and 30 days, and every 30 days from then on', () => {
    const waits: number[] = [];
    let day = TODAY;
    let word: Repetition | undefined;
    for (let answer = 0; answer < 7; answer++) {
      word = answered(word, true, day);
      waits.push(daysBetween(day, word.due));
      day = word.due;
    }

    expect(waits).toEqual([1, 3, 7, 14, 30, 30, 30]);
  });

  it('asks a word again today after a mistake, and tomorrow once it was right', () => {
    const wrong = answered({ step: 4, due: TODAY }, false, TODAY);
    expect(wrong).toEqual({ step: 0, due: TODAY });
    expect(rests(wrong, TODAY)).toBe(false);

    expect(answered(wrong, true, TODAY)).toEqual({ step: 1, due: '2026-12-29' });
  });

  it('counts one step a day, in whatever deck or tab the word was asked again', () => {
    const word = answered(undefined, true, TODAY);

    expect(answered(word, true, TODAY)).toBe(word);
  });

  it('counts from the day of the answer, not from the day it was due', () => {
    expect(answered({ step: 2, due: '2026-12-01' }, true, TODAY)).toEqual({ step: 3, due: '2027-01-04' });
  });

  it('rests until the day it is due, but not until a day no step reaches', () => {
    expect(rests({ step: 1, due: '2026-12-29' }, TODAY)).toBe(true);
    expect(rests({ step: 1, due: TODAY }, TODAY)).toBe(false);
    expect(rests({ step: 5, due: addDays(TODAY, 30) }, TODAY)).toBe(true);
  });

  it('does not wait longer than the step of a word when the clock was wrong', () => {
    expect(rests({ step: 1, due: '2027-01-19' }, TODAY)).toBe(false);
    expect(rests({ step: 0, due: '2027-01-18' }, TODAY)).toBe(false);
    // Over a time zone to the west it is yesterday again: no reason to ask at once.
    expect(rests(answered(undefined, true, TODAY), addDays(TODAY, -1))).toBe(true);
    expect(rests({ step: 5, due: addDays(TODAY, 30) }, addDays(TODAY, -1))).toBe(true);
  });

  it('begins a day at four in the morning, for those who learn after a late shift', () => {
    expect(learningDay(new Date(2026, 11, 28, 23, 50))).toBe('2026-12-28');
    expect(learningDay(new Date(2026, 11, 29, 3, 59))).toBe('2026-12-28');
    expect(learningDay(new Date(2026, 11, 29, 4, 0))).toBe('2026-12-29');
    expect(learningDay(new Date(2027, 0, 1, 1, 0))).toBe('2026-12-31');
  });

  it('counts days over the change of the clocks and the end of a year', () => {
    expect(addDays('2027-03-27', 1)).toBe('2027-03-28');
    expect(addDays('2027-03-28', 1)).toBe('2027-03-29');
    expect(addDays('2027-10-30', 3)).toBe('2027-11-02');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(daysBetween('2027-03-27', '2027-03-30')).toBe(3);
  });

  it('reads back what it wrote, and leaves out only the entries that are broken', () => {
    const words = new Map([['w1', { step: 1, due: TODAY }]]);
    expect(repetitionsCodec.parse(repetitionsCodec.serialize(words))).toEqual(words);

    const good = { step: 5, due: TODAY };
    const raw = { good, a: null, b: { step: 9, due: TODAY }, c: { step: 1.5, due: TODAY }, d: { step: 1, due: 'soon' }, e: { step: 1 }, f: { step: 1, due: '2026-12-45' } };
    expect(repetitionsCodec.parse(JSON.stringify(raw))).toEqual(new Map([['good', good]]));
    for (const other of ['null', '[]', '"text"', '3']) expect(repetitionsCodec.parse(other)).toBeUndefined();
  });
});

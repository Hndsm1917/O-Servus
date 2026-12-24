import { adminWord, SEMMEL } from '../../../testing/words';
import { matches, nextMatch, parseFilter } from './word-filter';

describe('word filter', () => {
  const finds = (q: string, headword: string): boolean => matches(adminWord('x', { headword }), { q });

  it('finds umlauts and ß however they are typed', () => {
    for (const q of ['Straße', 'strasse', 'STRASSE', 'straß']) expect(finds(q, 'Straße')).toBe(true);
    for (const q of ['über', 'uber', 'ueber', 'über']) expect(finds(q, 'über')).toBe(true);
    for (const q of ['tur', 'tür', 'tuer']) expect(finds(q, 'Tür')).toBe(true);
    expect(finds('neu', 'neu')).toBe(true);
    expect(finds('tor', 'Tür')).toBe(false);
  });

  it('searches the word, the translation and the examples, but not across them', () => {
    expect(matches(SEMMEL, { q: ' bread ' })).toBe(true);
    expect(matches(SEMMEL, { q: 'bitte' })).toBe(true);
    expect(matches(SEMMEL, { q: 'semmelbread' })).toBe(false);
  });

  it('combines the filters', () => {
    expect(matches(SEMMEL, { level: 'A1', pos: 'noun', day: '1', austrian: 'yes' })).toBe(true);
    expect(matches(SEMMEL, { level: 'B1', pos: 'noun' })).toBe(false);
    expect(matches(SEMMEL, { day: '2' })).toBe(false);
    expect(matches(SEMMEL, { day: '11' })).toBe(false);
  });

  it('selects by what is missing', () => {
    const draft = adminWord('neu', {}, {
      draftVersion: 1,
      ready: false,
      issues: [
        { code: 'translation-missing', severity: 'error' },
        { code: 'day-missing', severity: 'warning' }
      ]
    });
    for (const gap of ['errors', 'drafts', 'not-ready', 'translation', 'day'] as const) {
      expect(matches(draft, { gap })).toBe(true);
      expect(matches(SEMMEL, { gap })).toBe(false);
    }
    expect(matches(draft, { gap: 'example' })).toBe(false);
  });

  it('goes on from the place in the whole list, even when the word itself no longer matches', () => {
    const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) =>
      adminWord(id, { isAustrian: id !== 'b' })
    );
    const words = [a, b, c, d];
    expect(nextMatch(words, 'b', { austrian: 'yes' })?.id).toBe('c');
    expect(nextMatch(words, 'd', { austrian: 'yes' })?.id).toBe('a');
    expect(nextMatch([a, b], 'a', { austrian: 'yes' })).toBeNull();
  });

  it('ignores what it does not know in an address', () => {
    expect(parseFilter({ q: 'x', level: 'Z9', pos: 'noun', day: '1a', gap: 'toString', austrian: 'no' })).toEqual({
      q: 'x',
      level: undefined,
      pos: 'noun',
      day: undefined,
      austrian: undefined,
      gap: undefined
    });
  });
});

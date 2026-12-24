import { adminWord, SEMMEL } from '../../../../testing/words';
import { EMPTY_DRAFT, findTwins, isMediaUrl, issuesOf } from './draft';

describe('draft', () => {
  it('finds words that are written the same, but not the word itself', () => {
    const typed = { ...EMPTY_DRAFT, headword: ' semmel ' };
    expect(findTwins([SEMMEL], 'new', typed)).toEqual([SEMMEL]);
    expect(findTwins([SEMMEL], SEMMEL.id, typed)).toEqual([]);
    expect(findTwins([adminWord('x', { headword: '' })], 'new', EMPTY_DRAFT)).toEqual([]);
  });

  it('calls a twin a duplicate only with the same part of speech, as the API does', () => {
    const duplicate = (partOfSpeech: 'noun' | 'verb' | null, twin = SEMMEL) =>
      issuesOf({ ...EMPTY_DRAFT, headword: 'Semmel', partOfSpeech }, [], [twin]).find(({ code }) => code === 'duplicate');

    expect(duplicate('noun')).toEqual({ code: 'duplicate', severity: 'error', lexemeId: 'semmel' });
    expect(duplicate('noun', { ...SEMMEL, ready: false })?.severity).toBe('warning');
    expect(duplicate('verb')).toBeUndefined();
    expect(duplicate(null)).toBeUndefined();
  });

  it('accepts only complete https addresses', () => {
    expect(isMediaUrl(null)).toBe(true);
    expect(isMediaUrl('https://example.org/a.jpg')).toBe(true);
    for (const url of ['http://example.org/a.jpg', 'javascript:alert(1)', 'example.org', 'https:'])
      expect(isMediaUrl(url)).toBe(false);
  });
});

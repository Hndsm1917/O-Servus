import { describe, expect, it } from 'vitest';

import { displayHeadword, isUnlocked, type Lexeme } from './lexeme.model';

describe('isUnlocked', () => {
  it('opens your own level and everything below it', () => {
    expect(isUnlocked('A1', 'A2')).toBe(true);
    expect(isUnlocked('A2', 'A2')).toBe(true);
    expect(isUnlocked('A1', 'C1')).toBe(true);
  });

  it('keeps levels you have not reached closed', () => {
    expect(isUnlocked('B2', 'A2')).toBe(false);
    expect(isUnlocked('B1', 'A2')).toBe(false);
    expect(isUnlocked('C1', 'B2')).toBe(false);
  });

  it('opens nothing above A1 for a beginner', () => {
    expect(isUnlocked('A1', 'A1')).toBe(true);
    expect(isUnlocked('A2', 'A1')).toBe(false);
  });
});

describe('displayHeadword', () => {
  const base: Lexeme = {
    id: 'x',
    kind: 'word',
    level: 'A1',
    headword: 'Tag',
    partOfSpeech: 'noun',
    translation: 'day',
    isAustrian: false,
    standardVariant: null,
    imageUrl: null,
    audioUrl: null,
    dayIds: [],
    examples: []
  };

  it('lists a noun with its article, the way a dictionary does', () => {
    const noun = { ...base, noun: { article: 'der' as const, plural: 'die Tage', genitive: null } };
    expect(displayHeadword(noun)).toBe('der Tag');
  });

  it('leaves anything without an article alone', () => {
    expect(displayHeadword({ ...base, headword: 'gehen', partOfSpeech: 'verb' })).toBe('gehen');
    expect(displayHeadword({ ...base, kind: 'phrase', headword: 'Grüß Gott!' })).toBe('Grüß Gott!');
  });
});

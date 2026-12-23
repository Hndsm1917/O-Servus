import { describe, expect, it } from 'vitest';
import { groupBy, type LexemeRow, toLexeme } from './lexicon.mapper.js';

const base: LexemeRow = {
  id: 'l1',
  kind: 'word',
  level: 'A1',
  headword: 'Tag',
  part_of_speech: 'noun',
  is_austrian: false,
  standard_variant: null,
  image_url: null,
  audio_url: null,
  translation: 'день',
  n_article: null,
  n_plural: null,
  n_genitive: null,
  v_auxiliary: null,
  v_is_separable: null,
  v_is_irregular: null,
  v_present_ich: null,
  v_present_du: null,
  v_present_er: null,
  v_present_wir: null,
  v_present_ihr: null,
  v_present_sie: null,
  v_praeteritum: null,
  v_partizip_2: null,
  a_present: false,
  a_comparative: null,
  a_superlative: null,
};

describe('toLexeme', () => {
  it('omits noun/verb/adjective when the joins are empty', () => {
    const lexeme = toLexeme(base, [], [1, 2]);
    expect(lexeme).toEqual({
      id: 'l1',
      kind: 'word',
      level: 'A1',
      headword: 'Tag',
      partOfSpeech: 'noun',
      translation: 'день',
      isAustrian: false,
      standardVariant: null,
      imageUrl: null,
      audioUrl: null,
      dayIds: [1, 2],
      examples: [],
    });
    expect('noun' in lexeme).toBe(false);
  });

  it('keeps a null plural on a noun', () => {
    const lexeme = toLexeme({ ...base, n_article: 'das', n_plural: null, n_genitive: 'des Wassers' }, [], []);
    expect(lexeme.noun).toEqual({ article: 'das', plural: null, genitive: 'des Wassers' });
  });

  it('builds verb forms and examples', () => {
    const lexeme = toLexeme(
      {
        ...base,
        v_auxiliary: 'sein',
        v_is_separable: false,
        v_is_irregular: true,
        v_present_ich: 'gehe',
        v_present_du: 'gehst',
        v_present_er: 'geht',
        v_present_wir: 'gehen',
        v_present_ihr: 'geht',
        v_present_sie: 'gehen',
        v_praeteritum: 'ging',
        v_partizip_2: 'gegangen',
      },
      [{ id: 'e1', lexeme_id: 'l1', text: 'Ich gehe.', audio_url: null, translation: 'Я иду.' }],
      [2],
    );
    expect(lexeme.verb?.present.du).toBe('gehst');
    expect(lexeme.verb?.partizip2).toBe('gegangen');
    expect(lexeme.examples).toEqual([
      { id: 'e1', text: 'Ich gehe.', translation: 'Я иду.', audioUrl: null },
    ]);
  });

  it('builds adjective forms, including null ones', () => {
    const lexeme = toLexeme({ ...base, a_present: true, a_comparative: 'besser' }, [], []);
    expect(lexeme.adjective).toEqual({ comparative: 'besser', superlative: null });
  });
});

describe('groupBy', () => {
  it('keeps order within groups', () => {
    const grouped = groupBy([{ k: 'a', n: 1 }, { k: 'b', n: 2 }, { k: 'a', n: 3 }], (x) => x.k);
    expect(grouped.get('a')?.map((x) => x.n)).toEqual([1, 3]);
    expect(grouped.get('b')?.map((x) => x.n)).toEqual([2]);
  });
});

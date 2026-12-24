import type { Lexeme } from '@o-servus/shared';

import { describeWord } from './describe-change';

describe('describeWord', () => {
  it('lists the forms of a verb in the order of a grammar table', () => {
    const verb: Lexeme['verb'] = {
      auxiliary: 'sein',
      separable: false,
      irregular: true,
      // As the database returns them.
      present: { du: 'gehst', er: 'geht', ich: 'gehe', ihr: 'geht', sie: 'gehen', wir: 'gehen' },
      praeteritum: 'ging',
      partizip2: 'gegangen'
    };
    const word: Lexeme = {
      id: 'gehen',
      kind: 'word',
      level: 'A1',
      headword: 'gehen',
      partOfSpeech: 'verb',
      translation: 'to go',
      isAustrian: false,
      standardVariant: null,
      imageUrl: null,
      audioUrl: null,
      dayIds: [],
      examples: []
    };
    expect(describeWord({ before: word, after: { ...word, verb }, fields: ['verb'] })).toEqual([
      { label: 'Verb forms', before: '—', after: 'gehe, gehst, geht, gehen, geht, gehen, ging, sein gegangen, Irregular' }
    ]);
  });
});

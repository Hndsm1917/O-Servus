import type { LexemeDraft, LexemeIssueCode, Lexeme } from '@o-servus/shared';
import { describe, expect, it } from 'vitest';
import { toDraft, toLexeme } from './draft.mapper.js';
import { hasErrors, lexemeIssues } from './lexeme-rules.js';

const EXAMPLE = { id: 'e1', text: 'Brauchen Sie ein Sackerl?', translation: 'Do you need a bag?', audioUrl: null };

const bag: LexemeDraft = {
  kind: 'word',
  level: 'A1',
  headword: 'Sackerl',
  partOfSpeech: 'noun',
  translation: 'bag',
  isAustrian: true,
  standardVariant: 'Tüte',
  imageUrl: null,
  audioUrl: null,
  noun: { article: 'das', plural: 'die Sackerl', genitive: 'des Sackerls', noPlural: false },
  examples: [EXAMPLE],
};
const go: LexemeDraft = {
  ...bag,
  headword: 'gehen',
  partOfSpeech: 'verb',
  isAustrian: false,
  standardVariant: null,
  noun: undefined,
  verb: {
    auxiliary: 'sein',
    separable: false,
    irregular: true,
    present: { ich: 'gehe', du: 'gehst', er: 'geht', wir: 'gehen', ihr: 'geht', sie: 'gehen' },
    praeteritum: 'ging',
    partizip2: 'gegangen',
  },
};
const noForms = {
  auxiliary: null,
  separable: false,
  irregular: false,
  present: { ich: '', du: '', er: '', wir: '', ihr: '', sie: '' },
  praeteritum: '',
  partizip2: '',
};

const codes = (word: LexemeDraft | Lexeme, days = [1]): LexemeIssueCode[] =>
  lexemeIssues(word, days).map(({ code }) => code);

describe('lexemeIssues', () => {
  it('finds nothing wrong with complete words', () => {
    expect(codes(bag)).toEqual([]);
    expect(codes(go)).toEqual([]);
  });

  it.each<[LexemeIssueCode, Partial<LexemeDraft>]>([
    ['headword-missing', { headword: '  ' }],
    ['part-of-speech-missing', { partOfSpeech: null }],
    ['level-missing', { level: null }],
    ['translation-missing', { translation: '' }],
    ['article-missing', { noun: { ...bag.noun!, article: null } }],
    ['plural-unconfirmed', { noun: { ...bag.noun!, plural: '' } }],
    ['plural-unconfirmed', { noun: { ...bag.noun!, noPlural: true } }],
    ['example-incomplete', { examples: [{ ...EXAMPLE, translation: ' ' }] }],
    ['example-incomplete', { examples: [{ ...EXAMPLE, text: '' }] }],
  ])('%s is an error', (code, change) => {
    const issues = lexemeIssues({ ...bag, ...change }, [1]);
    expect(issues).toEqual([{ code, severity: 'error' }]);
    expect(hasErrors(issues)).toBe(true);
  });

  it.each<[LexemeIssueCode, Partial<LexemeDraft>]>([
    ['genitive-missing', { noun: { ...bag.noun!, genitive: null } }],
    ['example-missing', { examples: [] }],
    ['standard-variant-missing', { standardVariant: null }],
    ['verb-forms-missing', { partOfSpeech: 'verb', noun: undefined }],
    ['verb-forms-missing', { partOfSpeech: 'verb', noun: undefined, verb: noForms }],
    ['degrees-missing', { partOfSpeech: 'adjective', adjective: { comparative: 'besser', superlative: null } }],
  ])('%s is only a warning', (code, change) => {
    const issues = lexemeIssues({ ...bag, ...change }, [1]);
    expect(issues).toEqual([{ code, severity: 'warning' }]);
    expect(hasErrors(issues)).toBe(false);
  });

  it('warns about a word in no day', () => {
    expect(codes(bag, [])).toEqual(['day-missing']);
  });

  it.each([
    ['one form', { ...noForms, praeteritum: 'ging' }],
    ['a mark', { ...noForms, separable: true }],
    ['everything but one form', { ...go.verb!, partizip2: '' }],
    ['no auxiliary', { ...go.verb!, auxiliary: null }],
  ])('refuses verb forms begun and not finished: %s', (_, verb) => {
    expect(codes({ ...go, verb })).toEqual(['verb-forms-incomplete']);
  });

  it('takes an empty plural of a finished word as "there is none"', () => {
    const milk = toLexeme('milk', { ...bag, noun: { ...bag.noun!, plural: null, noPlural: true } }, [1]);
    expect(milk.noun?.plural).toBeNull();
    expect(codes(milk)).toEqual([]);
    expect(codes(toDraft(milk))).toEqual([]);
  });
});

describe('draft mapper', () => {
  it('brings a ready word through editing unchanged', () => {
    for (const draft of [bag, go]) {
      const lexeme = toLexeme('w1', draft, [2, 3]);
      expect(toLexeme('w1', toDraft(lexeme), [2, 3])).toEqual(lexeme);
    }
  });

  // Compared with what was typed: a field lost on the way in would be lost on the way back too.
  it('puts every field in its place', () => {
    const verb = {
      auxiliary: 'haben',
      separable: true,
      irregular: true,
      present: { ich: 'p1', du: 'p2', er: 'p3', wir: 'p4', ihr: 'p5', sie: 'p6' },
      praeteritum: 'p7',
      partizip2: 'p8',
    } as const;
    const media = { imageUrl: 'https://example.org/a.jpg', audioUrl: 'https://example.org/a.mp3' };
    const example = { ...EXAMPLE, audioUrl: 'https://example.org/e.mp3' };
    const { noun, ...common } = { ...go, ...media, examples: [example] };
    expect(noun).toBeUndefined();

    expect(toLexeme('w1', { ...common, verb }, [2])).toEqual({ ...common, id: 'w1', dayIds: [2], verb });
    const adjective = { comparative: 'besser', superlative: 'am besten' };
    const { verb: ofVerb, ...plain } = common;
    expect(ofVerb).toBeDefined();
    expect(toLexeme('w1', { ...plain, partOfSpeech: 'adjective', adjective }, [])).toEqual({
      ...plain,
      id: 'w1',
      dayIds: [],
      partOfSpeech: 'adjective',
      adjective,
    });
    expect(toLexeme('w1', bag, []).noun).toEqual({ article: 'das', plural: 'die Sackerl', genitive: 'des Sackerls' });
  });

  it('trims texts and turns empty optional ones into null', () => {
    const lexeme = toLexeme('w1', { ...bag, headword: ' Sackerl ', standardVariant: ' ' }, []);
    expect(lexeme.headword).toBe('Sackerl');
    expect(lexeme.standardVariant).toBeNull();
  });

  it('leaves behind forms of another part of speech and forms never filled in', () => {
    const adverb = toLexeme('w1', { ...bag, partOfSpeech: 'adverb', verb: go.verb }, []);
    expect(Object.keys(adverb)).not.toEqual(expect.arrayContaining(['noun']));
    expect(adverb.verb).toBeUndefined();
    expect(toLexeme('w1', { ...go, verb: noForms }, []).verb).toBeUndefined();
  });

  it('refuses a draft nobody has checked', () => {
    expect(() => toLexeme('w1', { ...bag, level: null }, [])).toThrow(/not checked/);
  });
});

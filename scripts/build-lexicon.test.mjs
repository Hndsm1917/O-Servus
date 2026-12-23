import assert from 'node:assert/strict';
import test from 'node:test';

import { buildLexicon, dayIdsByWord, headwordKey, mapPartOfSpeech, mapWordToLexeme } from './build-lexicon.mjs';

const word = (over = {}) => ({
  id: 'w1', term: 'Amt', plural: 'die Ämter', gender: 'das', partOfSpeech: 'Nomen',
  translation: 'ведомство', example: 'Das Amt ist zu.', exampleTranslation: 'Ведомство закрыто.',
  unit: 'Lektion 11', isAustrian: false, ...over
});

test('noun maps to noun forms, A1, word id kept', () => {
  const l = mapWordToLexeme(word(), [3]);
  assert.equal(l.id, 'w1');
  assert.equal(l.level, 'A1');
  assert.equal(l.kind, 'word');
  assert.equal(l.partOfSpeech, 'noun');
  assert.deepEqual(l.noun, { article: 'das', plural: 'die Ämter', genitive: null });
  assert.deepEqual(l.dayIds, [3]);
  assert.equal(l.examples[0].translation, 'Ведомство закрыто.');
});

test('non-noun has no noun block; missing example gives []', () => {
  const l = mapWordToLexeme(word({ partOfSpeech: 'Verb + Modal', gender: null, plural: null, example: null }));
  assert.equal(l.partOfSpeech, 'verb');
  assert.equal(l.noun, undefined);
  assert.deepEqual(l.examples, []);
});

test('part of speech table, Fragewort split, unknown -> null', () => {
  assert.equal(mapPartOfSpeech({ term: 'wer', partOfSpeech: 'Fragewort' }), 'pronoun');
  assert.equal(mapPartOfSpeech({ term: 'wo', partOfSpeech: 'Fragewort' }), 'adverb');
  assert.equal(mapPartOfSpeech({ term: 'x', partOfSpeech: 'Präp + Akk' }), 'preposition');
  assert.equal(mapPartOfSpeech({ term: 'x', partOfSpeech: 'Foo' }), null);
});

test('Ausdruck with whitespace is a phrase', () => {
  assert.equal(mapWordToLexeme(word({ term: 'Und dir', partOfSpeech: 'Ausdruck', gender: null })).kind, 'phrase');
  assert.equal(mapWordToLexeme(word({ term: 'danke', partOfSpeech: 'Ausdruck', gender: null })).kind, 'word');
});

test('dayIdsByWord and headwordKey', () => {
  const m = dayIdsByWord([{ day: 2, wordIds: ['a', 'b'] }, { day: 1, wordIds: ['a'] }]);
  assert.deepEqual(m.get('a'), [1, 2]);
  assert.equal(headwordKey('Grüß Gott!'), headwordKey('grüß  gott'));
});

const hand = {
  id: 'lex-0001', kind: 'word', level: 'A2', headword: 'Amt', partOfSpeech: 'noun', translation: 'office',
  isAustrian: false, standardVariant: null, imageUrl: null, audioUrl: null, dayIds: [9],
  examples: [{ id: 'ex-0001-1', text: 't', translation: 't', audioUrl: null }]
};
const existing = { note: 'n', locale: 'en', userLevel: 'A2', lexemes: [hand] };

test('collision: hand-written fields win, word id and lower level taken, day ids unioned', () => {
  const lex = buildLexicon({ words: [word()], units: [{ day: 3, wordIds: ['w1'] }], existing });
  assert.equal(lex.lexemes.length, 1);
  const [l] = lex.lexemes;
  assert.equal(l.id, 'w1');
  assert.equal(l.translation, 'office');
  assert.equal(l.level, 'A1');
  assert.deepEqual(l.dayIds, [3, 9]);
});

test('hand-written without collision is kept; top-level fields preserved; sorted; idempotent', () => {
  const other = { ...hand, id: 'lex-0002', headword: 'Zebra', level: 'A1', dayIds: [] };
  const words = [word(), word({ id: 'w2', term: 'Auto', gender: 'das' })];
  const first = buildLexicon({ words, units: [], existing: { ...existing, lexemes: [hand, other] } });
  assert.equal(first.note, 'n');
  assert.equal(first.userLevel, 'A2');
  assert.deepEqual(first.lexemes.map((l) => l.headword), ['Amt', 'Auto', 'Zebra']);
  assert.deepEqual(buildLexicon({ words, units: [], existing: first }), first);
});

test('stale generated lexemes are dropped and regenerated', () => {
  const lex = buildLexicon({
    words: [word({ translation: 'neu' })],
    existing: { ...existing, lexemes: [mapWordToLexeme(word({ translation: 'alt' }))] }
  });
  assert.equal(lex.lexemes[0].translation, 'neu');
});

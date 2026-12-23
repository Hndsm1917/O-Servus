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
  assert.equal(headwordKey('Grüß Gott!'), headwordKey('Grüß  Gott'));
  assert.notEqual(headwordKey('Morgen'), headwordKey('morgen'));
});

const seed = {
  id: 'lex-0001', kind: 'word', level: 'A2', headword: 'Amt', partOfSpeech: 'noun', translation: 'ведомство (seed)',
  isAustrian: false, standardVariant: null, imageUrl: null, audioUrl: null, dayIds: [],
  examples: [{ id: 'ex-0001-1', text: 't', translation: 't', audioUrl: null }]
};
const seeds = { userLevel: 'A2', lexemes: [seed] };

test('collision: seed fields win, word id and lower level taken, generated dayIds used', () => {
  const lex = buildLexicon({ words: [word()], units: [{ day: 3, wordIds: ['w1'] }], seeds });
  assert.equal(lex.lexemes.length, 1);
  const [l] = lex.lexemes;
  assert.equal(l.id, 'w1');
  assert.equal(l.translation, 'ведомство (seed)');
  assert.equal(l.level, 'A1');
  assert.deepEqual(l.dayIds, [3]);
});

test('seed without examples still collides and survives a second run', () => {
  const bare = { ...seed, examples: [], translation: 'bare' };
  const input = { words: [word()], units: [], seeds: { lexemes: [bare] } };
  const first = buildLexicon(input);
  assert.equal(first.lexemes.length, 1);
  assert.equal(first.lexemes[0].translation, 'bare');
  assert.deepEqual(buildLexicon(input), first);
});

test('collision key includes partOfSpeech and is case-sensitive', () => {
  const adv = word({ id: 'w2', term: 'morgen', gender: null, plural: null, partOfSpeech: 'Adverb' });
  const noun = word({ id: 'w3', term: 'Morgen', partOfSpeech: 'Nomen' });
  const s = { ...seed, headword: 'Morgen', partOfSpeech: 'noun' };
  const lex = buildLexicon({ words: [adv, noun], seeds: { lexemes: [s] } });
  assert.equal(lex.lexemes.length, 2);
  assert.equal(lex.lexemes.find((l) => l.id === 'w3').translation, 'ведомство (seed)');
  assert.equal(lex.lexemes.find((l) => l.id === 'w2').translation, 'ведомство');
});

test('dayIds follow units.json; non-colliding seeds get [] unless in a unit', () => {
  const other = { ...seed, id: 'lex-0002', headword: 'Zebra', level: 'A1' };
  const input = (day) => ({ words: [word()], units: [{ day, wordIds: ['w1'] }], seeds: { lexemes: [other] } });
  assert.deepEqual(buildLexicon(input(3)).lexemes.find((l) => l.id === 'w1').dayIds, [3]);
  assert.deepEqual(buildLexicon(input(4)).lexemes.find((l) => l.id === 'w1').dayIds, [4]);
  assert.deepEqual(buildLexicon(input(4)).lexemes.find((l) => l.id === 'lex-0002').dayIds, []);
});

test('generated note, locale ru, sorted, deterministic', () => {
  const words = [word(), word({ id: 'w2', term: 'Auto' })];
  const other = { ...seed, id: 'lex-0002', headword: 'Zebra', level: 'A1' };
  const lex = buildLexicon({ words, seeds: { userLevel: 'B1', lexemes: [other] } });
  assert.equal(lex.locale, 'ru');
  assert.equal(lex.userLevel, 'B1');
  assert.match(lex.note, /pnpm build:lexicon/);
  assert.deepEqual(lex.lexemes.map((l) => l.headword), ['Amt', 'Auto', 'Zebra']);
});

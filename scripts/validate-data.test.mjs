import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { validateDataDir, validateDataset, validateExercise } from './validate-data.mjs';

const ok = (e) => assert.deepEqual(validateExercise(e), []);
const bad = (e, re) => assert.match(validateExercise(e).join('\n'), re);

test('the committed dataset is valid', async () => {
  assert.deepEqual((await validateDataDir()).errors, []);
});

test('screen readers are told the language the course really has', async () => {
  const read = (path) => readFile(new URL(`../apps/web/${path}`, import.meta.url), 'utf8');
  const { locale } = JSON.parse(await read('public/data/lexicon.json'));
  const directive = await read('src/app/core/i18n/content-lang.directive.ts');
  assert.equal(directive.match(/CONTENT_LANG = '([^']+)'/)?.[1], locale);
});

test('valid exercises of every type pass', () => {
  ok({ id: 'a', instructions: 'x', type: 'transform', items: [{ stimulus: 's', answer: 'a', accepted: ['b'] }] });
  ok({ id: 'a', instructions: 'x', type: 'gap-fill', items: [{ textBefore: '', textAfter: '.', hint: 'h', answer: 'a' }] });
  ok({ id: 'a', instructions: 'x', type: 'multiple-choice', items: [{ prompt: 'p', options: ['a', 'b'], correctIndex: 1 }] });
  ok({ id: 'a', instructions: 'x', type: 'free-production', minSentences: 3, sampleAnswers: ['s'], checklist: ['c'] });
  ok({ id: 'a', instructions: 'x', type: 'speaking', prompts: ['p'], checklist: ['c'] });
  ok({ id: 'a', instructions: 'x', type: 'word-drill', mode: 'gender' });
});

test('invalid exercises are reported', () => {
  bad({ id: 'a', instructions: 'x', type: 'nope' }, /unknown "type"/);
  bad({ id: 'a', instructions: 'x', type: 'multiple-choice', items: [{ prompt: 'p', options: ['a', 'b'], correctIndex: 2 }] }, /correctIndex/);
  bad({ id: 'a', instructions: 'x', type: 'free-production', minSentences: 0, sampleAnswers: ['s'], checklist: ['c'] }, /minSentences/);
  bad({ id: 'a', instructions: 'x', type: 'word-drill', mode: 'other' }, /mode/);
  bad({ id: '', instructions: 'x', type: 'speaking', prompts: [], checklist: ['c'] }, /"id"[\s\S]*"prompts"/);
  bad({ id: 'a', instructions: 'x', type: 'transform', items: [] }, /items/);
});

const unit = (id, day, wordIds = ['w1']) => ({ id, day, week: 1, title: 't', grammarSummary: [{ type: 'paragraph', text: 'x' }], wordIds });
const lexeme = (id, translation = 'x') => ({
  id, headword: id, translation, level: 'A1', kind: 'word', partOfSpeech: 'adverb', examples: [], dayIds: []
});
const lexicon = { lexemes: [lexeme('w1'), lexeme('w2')] };
const drill = (id, wordIds) => ({ id, instructions: 'x', type: 'word-drill', mode: 'gender', wordIds });

test('dataset cross-checks', () => {
  const run = (units, exercisesByFile, lex = lexicon) => validateDataset({ units, lexicon: lex, exercisesByFile });
  const errs = (units, files) => run(units, files).errors.join('\n');

  assert.deepEqual(run([unit('day-1', 1)], { 'day-1': [drill('d1', ['w1'])] }), { errors: [], warnings: [] });
  const missing = run([unit('day-1', 1)], {});
  assert.deepEqual(missing.errors, []);
  assert.match(missing.warnings.join(), /no exercises\/day-1\.json yet/);
  assert.match(errs([unit('day-1', 1)], { 'day-1': [], 'day-2': [] }), /no unit "day-2"/);
  assert.match(errs([unit('day-1', 1, ['zz'])], { 'day-1': [] }), /wordId zz/);
  assert.match(errs([unit('day-1', 1)], { 'day-1': [drill('d1', ['zz'])] }), /wordId zz/);
  // a word the lexicon does not have
  const onlyW1 = { lexemes: [lexeme('w1')] };
  const stale = run([unit('day-1', 1, ['w2'])], { 'day-1': [drill('d1', ['w2'])] }, onlyW1).errors.join('\n');
  assert.match(stale, /units\.json\[0\] "day-1": wordId w2 not found in lexicon\.json/);
  assert.match(stale, /day-1\.json\[0\]: wordId w2 not found in lexicon\.json/);
  const dupLex = run([unit('day-1', 1)], {}, { lexemes: [lexeme('w1'), lexeme('w1'), lexeme('w2', '')] }).errors.join('\n');
  assert.match(dupLex, /duplicate lexeme id "w1"/);
  assert.match(dupLex, /"w2": translation-missing/);
  const badEnums = run([unit('day-1', 1)], {}, { lexemes: [
    lexeme('w1'), { ...lexeme('w2'), level: 'Z9', kind: 'idiom', partOfSpeech: 'noun2' }
  ] }).errors.join('\n');
  assert.match(badEnums, /"level" must be one of/);
  assert.match(badEnums, /"kind" must be one of/);
  assert.match(badEnums, /"partOfSpeech" must be one of/);
  const broken = run([unit('day-1', 1)], {}, { lexemes: [
    lexeme('w1'), { ...lexeme('w2'), examples: undefined, dayIds: null, verb: {} }
  ] }).errors.join('\n');
  assert.match(broken, /"examples" must be[\s\S]*"dayIds" must be[\s\S]*"verb" must have/);
  const incomplete = run([unit('day-1', 1)], {}, { lexemes: [
    { ...lexeme('w1'), partOfSpeech: 'noun' }, { ...lexeme('w2'), headword: 'w1', partOfSpeech: 'noun', noun: { article: 'die', plural: null } }
  ] }).errors.join('\n');
  assert.match(incomplete, /"w1": article-missing/);
  assert.match(incomplete, /"w2": w1 \(noun\) is already there as "w1"/);
  assert.match(validateDataset({ units: [], exercisesByFile: {} }).errors.join(), /lexicon\.json: must contain/);
  const dup = errs([unit('day-1', 1), unit('day-2', 2)], { 'day-1': [drill('d', ['w1'])], 'day-2': [drill('d', ['w1'])] });
  assert.match(dup, /duplicates/);
  assert.equal(dup.split('\n').filter((l) => /duplicates/.test(l)).length, 1);
  assert.match(errs([unit('day-1', 1), unit('day-2', 1)], { 'day-1': [], 'day-2': [] }), /day 1 already used/);
});

test('malformed structures give readable errors instead of throwing', () => {
  const e = (units, files) => validateDataset({ units, lexicon, exercisesByFile: files }).errors.join('\n');
  assert.match(e([null, unit('day-1', 1)], { 'day-1': {} }), /units\.json\[0\][\s\S]*day-1\.json: must contain an array/);
  assert.match(e([unit('day-1', 1)], { 'day-1': [null] }), /day-1\.json\[0\]: must be an object/);
  assert.match(e({}, {}), /units\.json: must contain an array/);
});

test('unknown keys are rejected', () => {
  bad({ id: 'a', instructions: 'x', type: 'transform', items: [{ stimulus: 's', answer: 'a', acepted: ['b'] }] }, /unknown key "acepted"/);
  bad({ id: 'a', instructions: 'x', type: 'speaking', prompts: ['p'], checklist: ['c'], extra: 1 }, /unknown key "extra"/);
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateDataDir, validateDataset, validateExercise } from './validate-data.mjs';

const ok = (e) => assert.deepEqual(validateExercise(e), []);
const bad = (e, re) => assert.match(validateExercise(e).join('\n'), re);

test('the committed dataset is valid', async () => {
  assert.deepEqual(await validateDataDir(), []);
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
const drill = (id, wordIds) => ({ id, instructions: 'x', type: 'word-drill', mode: 'gender', wordIds });

test('dataset cross-checks', () => {
  const words = [{ id: 'w1' }];
  const run = (units, exercisesByFile) => validateDataset({ units, words, exercisesByFile }).join('\n');

  assert.equal(run([unit('day-1', 1)], { 'day-1': [drill('d1', ['w1'])] }), '');
  assert.match(run([unit('day-1', 1)], {}), /missing exercises\/day-1\.json/);
  assert.match(run([unit('day-1', 1)], { 'day-1': [], 'day-2': [] }), /no unit "day-2"/);
  assert.match(run([unit('day-1', 1, ['zz'])], { 'day-1': [] }), /wordId zz/);
  assert.match(run([unit('day-1', 1)], { 'day-1': [drill('d1', ['zz'])] }), /wordId zz/);
  assert.match(
    run([unit('day-1', 1), unit('day-2', 2)], { 'day-1': [drill('d', ['w1'])], 'day-2': [drill('d', ['w1'])] }),
    /duplicates/
  );
  assert.match(run([unit('day-1', 1), unit('day-2', 1)], { 'day-1': [], 'day-2': [] }), /day 1 already used/);
});

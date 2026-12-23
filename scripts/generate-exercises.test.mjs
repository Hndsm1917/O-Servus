import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildExerciseSchema, buildPrompt, normalizeExercises, parseArgs } from './generate-exercises.mjs';

test('parseArgs', () => {
  assert.deepEqual(parseArgs(['--', '--day', '15', '--dry-run']), { day: 15, dryRun: true, force: false });
  assert.throws(() => parseArgs([]));
  assert.throws(() => parseArgs(['--day', 'x']));
});

test('schema covers every exercise type and is strict', () => {
  const variants = buildExerciseSchema().properties.exercises.items.anyOf;
  assert.deepEqual(
    variants.map((v) => v.properties.type.enum[0]),
    ['transform', 'gap-fill', 'multiple-choice', 'free-production', 'speaking', 'word-drill']
  );
  assert.ok(variants.every((v) => v.additionalProperties === false));
});

test('prompt mentions unit id and words; ids get prefixed', () => {
  const unit = { id: 'day-9', day: 9, week: 2, title: 'T', grammarSummary: [{ type: 'paragraph', text: 'x' }] };
  const { user } = buildPrompt(unit, [{ id: 'w1', term: 'Haus', gender: 'das', translation: 'дом' }]);
  assert.match(user, /w1 \| das Haus \| дом/);
  assert.deepEqual(normalizeExercises('day-9', [{ id: 'gap' }, { id: 'day-9-x' }]).map((e) => e.id), ['day-9-gap', 'day-9-x']);
});

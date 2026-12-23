import assert from 'node:assert/strict';
import { after, test } from 'node:test';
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

// --- main flow with a mocked client and a temp data dir ---
import { mkdtemp, mkdir, rm, writeFile, readFile, access } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generate } from './generate-exercises.mjs';

const unitOf = (day, wordIds = ['w1']) => ({
  id: `day-${day}`, day, week: 1, title: 'T', grammarSummary: [{ type: 'paragraph', text: 'x' }], wordIds
});
const goodDrill = (id) => ({ id, type: 'word-drill', instructions: 'x', mode: 'gender', wordIds: ['w1'] });

const tempDirs = [];
after(() => Promise.all(tempDirs.map((d) => rm(d, { recursive: true, force: true }))));

async function fixture({ withDay2File = false } = {}) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'gen-'));
  tempDirs.push(dir);
  await mkdir(path.join(dir, 'exercises'));
  await writeFile(path.join(dir, 'units.json'), JSON.stringify([unitOf(1), unitOf(2), unitOf(3)]));
  await writeFile(path.join(dir, 'words.json'), JSON.stringify([{ id: 'w1', term: 'Haus', gender: 'das', translation: 'дом' }]));
  await writeFile(path.join(dir, 'lexicon.json'), JSON.stringify({ lexemes: [{ id: 'w1', headword: 'Haus', translation: 'дом' }] }));
  await writeFile(path.join(dir, 'exercises', 'day-1.json'), JSON.stringify([goodDrill('day-1-words')]));
  if (withDay2File) await writeFile(path.join(dir, 'exercises', 'day-2.json'), JSON.stringify([goodDrill('day-2-words')]));
  return dir;
}
const mockClient = (text, calls = []) => ({
  messages: { create: async (params) => (calls.push(params), { stop_reason: 'end_turn', content: [{ type: 'text', text }] }) }
});
const silent = () => {};
const has = (p) => access(p).then(() => true, () => false);

test('generate writes valid output even though other units have no exercises yet', async () => {
  const dir = await fixture();
  const calls = [];
  const client = mockClient(JSON.stringify({ exercises: [goodDrill('words')] }), calls);
  const result = await generate({ day: 3, dataDir: dir, client, log: silent });
  assert.equal(result.written, true);
  assert.equal(calls[0].output_config.format.type, 'json_schema');
  const written = JSON.parse(await readFile(path.join(dir, 'exercises', 'day-3.json'), 'utf8'));
  assert.equal(written[0].id, 'day-3-words'); // prefixed
});

test('generate refuses to overwrite before any API call', async () => {
  const dir = await fixture();
  const calls = [];
  await assert.rejects(
    generate({ day: 1, dataDir: dir, client: mockClient('{}', calls), log: silent }),
    /already exists; pass --force/
  );
  assert.equal(calls.length, 0);
});

test('generate rejects bad model output and writes nothing', async () => {
  const cases = [
    ['not json', /not valid JSON/],
    [JSON.stringify({ items: [] }), /no "exercises" array/],
    [JSON.stringify({ exercises: [{ id: 'x', type: 'word-drill', instructions: 'i', mode: 'bogus' }] }), /invalid/],
    [JSON.stringify({ exercises: [{ ...goodDrill('w'), wordIds: ['nope'] }] }), /wordId nope/]
  ];
  for (const [text, re] of cases) {
    const dir = await fixture();
    await assert.rejects(generate({ day: 3, dataDir: dir, client: mockClient(text), log: silent }), re);
    assert.equal(await has(path.join(dir, 'exercises', 'day-3.json')), false);
  }
});

test('generate rejects ids clashing with another day', async () => {
  const dir = await fixture();
  await writeFile(path.join(dir, 'exercises', 'day-2.json'), JSON.stringify([goodDrill('day-3-words')]));
  const client = mockClient(JSON.stringify({ exercises: [goodDrill('words')] }));
  await assert.rejects(generate({ day: 3, dataDir: dir, client, log: silent }), /duplicates/);
});

test('--force overwrites', async () => {
  const dir = await fixture();
  const client = mockClient(JSON.stringify({ exercises: [goodDrill('day-1-new')] }));
  await generate({ day: 1, force: true, dataDir: dir, client, log: silent });
  assert.equal(JSON.parse(await readFile(path.join(dir, 'exercises', 'day-1.json'), 'utf8'))[0].id, 'day-1-new');
});

test('schema marks required arrays minItems 1', () => {
  const s = buildExerciseSchema();
  assert.equal(s.properties.exercises.minItems, 1);
  const speaking = s.properties.exercises.items.anyOf[4];
  assert.equal(speaking.properties.prompts.minItems, 1);
});

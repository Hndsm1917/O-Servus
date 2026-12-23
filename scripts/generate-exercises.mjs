// Generates apps/web/public/data/exercises/<unit.id>.json with the Claude API.
//
// Usage:
//   pnpm gen:exercises -- --day 15 --dry-run    # print prompt + schema, no API key needed
//   pnpm gen:exercises -- --day 15 [--force]    # call the API; --force overwrites an existing file
//
// Env (from .env, never printed): ANTHROPIC_API_KEY, optional ANTHROPIC_MODEL.
//
// Structured outputs: messages.create({ output_config: { format: { type: 'json_schema', schema } } }).
// The schema root must be an object, so the exercise array is wrapped as { exercises: [...] }.
// Structured outputs support only minItems 0/1 (the SDK's schema transform confirms this); other
// numeric/length bounds (correctIndex range, minSentences > 0) are enforced afterwards by the
// validator (scripts/validate-data.mjs). The JSON Schema mirrors packages/shared/src/models/unit.model.ts.
import Anthropic from '@anthropic-ai/sdk';
import { readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDataset, validateExerciseFile } from './validate-data.mjs';

const DATA_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../apps/web/public/data'
);
const DEFAULT_MODEL = 'claude-opus-5-5';

const str = { type: 'string' };
const strArray = { type: 'array', items: str };
const nonEmptyArray = (items) => ({ type: 'array', items, minItems: 1 });
const nonEmptyStrArray = nonEmptyArray(str);
const obj = (properties, required = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false
});
const exerciseVariant = (type, properties) =>
  obj({ id: str, type: { type: 'string', enum: [type] }, instructions: str, ...properties });

/** JSON Schema of the `Exercise` union (response wrapper: { exercises: Exercise[] }). */
export function buildExerciseSchema() {
  const variants = [
    exerciseVariant('transform', {
      items: nonEmptyArray(obj({ stimulus: str, answer: str, accepted: strArray }, ['stimulus', 'answer']))
    }),
    exerciseVariant('gap-fill', {
      items: nonEmptyArray(
        obj({ textBefore: str, textAfter: str, hint: str, answer: str, accepted: strArray }, [
          'textBefore',
          'textAfter',
          'hint',
          'answer'
        ])
      )
    }),
    exerciseVariant('multiple-choice', {
      items: nonEmptyArray(obj({ prompt: str, options: nonEmptyStrArray, correctIndex: { type: 'integer' } }))
    }),
    exerciseVariant('free-production', {
      minSentences: { type: 'integer' },
      sampleAnswers: nonEmptyStrArray,
      checklist: nonEmptyStrArray
    }),
    exerciseVariant('speaking', { prompts: nonEmptyStrArray, checklist: nonEmptyStrArray }),
    exerciseVariant('word-drill', {
      mode: { type: 'string', enum: ['gender', 'translation'] },
      wordIds: nonEmptyStrArray
    })
  ];
  // word-drill.wordIds is optional in the TS model
  variants[5].required = ['id', 'type', 'instructions', 'mode'];
  return obj({ exercises: nonEmptyArray({ anyOf: variants }) });
}

export function buildPrompt(unit, words) {
  const theory = unit.grammarSummary
    .map((b) => (b.type === 'example' ? `Example: ${b.text}` : b.text))
    .join('\n');
  const wordLines = words
    .map((w) => `- ${w.id} | ${[w.gender, w.term].filter(Boolean).join(' ')} | ${w.translation}`)
    .join('\n');

  const system =
    'You are a content author for an Austrian-German (Austrian standard, A1-A2) course for Russian speakers. ' +
    'Write exercises strictly grounded in the unit theory and vocabulary given. German content is correct, ' +
    'natural and Austrian where relevant; instructions and checklists are in Russian. Return only JSON matching the schema.';

  const user = [
    `Unit id: ${unit.id} (day ${unit.day}, week ${unit.week})`,
    `Title: ${unit.title}`,
    '',
    'Theory:',
    theory,
    '',
    'Unit words (id | term | translation):',
    wordLines || '(none)',
    '',
    'Produce 4-6 exercises as {"exercises": [...]}. Requirements:',
    `- Every "id" starts with "${unit.id}-" and all ids are unique (e.g. "${unit.id}-gap").`,
    '- Include a mix of types: transform and/or gap-fill, multiple-choice, one free-production (minSentences >= 3, with sampleAnswers and checklist), one speaking (prompts + checklist), and one word-drill (mode "gender" or "translation").',
    '- transform/gap-fill/multiple-choice: 4-8 items each; gap-fill "textBefore"/"textAfter" surround the gap, "answer" fills it, "hint" is a short Russian/grammar hint; use "accepted" only for genuinely equivalent answers.',
    '- multiple-choice: 3-4 options, "correctIndex" is the zero-based index of the one correct option.',
    '- word-drill "wordIds" may only contain ids from the word list above (or be omitted).',
    '- Do not teach grammar that is absent from the theory.'
  ].join('\n');

  return { system, user };
}

export function normalizeExercises(unitId, exercises) {
  // Defensive: enforce id prefix so ids stay globally unique across days.
  return exercises.map((e) =>
    typeof e.id === 'string' && !e.id.startsWith(`${unitId}-`) ? { ...e, id: `${unitId}-${e.id}` } : e
  );
}

export function parseArgs(argv) {
  const args = { day: null, dryRun: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') continue;
    if (a === '--dry-run') args.dryRun = true;
    else if (a === '--force') args.force = true;
    else if (a === '--day') args.day = Number(argv[++i]);
    else if (a.startsWith('--day=')) args.day = Number(a.slice(6));
    else throw new Error(`Unknown argument: ${a}`);
  }
  if (!Number.isInteger(args.day) || args.day <= 0) {
    throw new Error('Usage: pnpm gen:exercises -- --day N [--dry-run] [--force]');
  }
  return args;
}

const exists = (p) => access(p).then(() => true, () => false);
const readJson = async (p) => JSON.parse(await readFile(p, 'utf8'));

async function loadOtherExercises(dataDir, units, exceptId) {
  const result = {};
  for (const u of units) {
    if (u.id === exceptId) continue;
    const p = path.join(dataDir, 'exercises', `${u.id}.json`);
    if (await exists(p)) result[u.id] = await readJson(p);
  }
  return result;
}

/** Extracts and normalizes `exercises` from the model's text; throws a readable error otherwise. */
export function parseModelOutput(unitId, text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`Model output is not valid JSON (${error.message}).`);
  }
  if (!parsed || !Array.isArray(parsed.exercises)) {
    throw new Error('Model output has no "exercises" array (expected {"exercises": [...]}).');
  }
  return normalizeExercises(unitId, parsed.exercises);
}

/**
 * Core flow, injectable for tests. `client` needs `messages.create`; when omitted a real
 * Anthropic client is built from ANTHROPIC_API_KEY. Returns { written, warnings }.
 * Throws on any failure; nothing is written unless the new exercises are valid.
 */
export async function generate({ day, dryRun = false, force = false, dataDir = DATA_DIR, client, model, log = console.log }) {
  const units = await readJson(path.join(dataDir, 'units.json'));
  const words = await readJson(path.join(dataDir, 'words.json'));
  const lexicon = await readJson(path.join(dataDir, 'lexicon.json'));
  const unit = units.find((u) => u.day === day);
  if (!unit) throw new Error(`No unit with day ${day} in units.json`);

  const wordById = new Map(words.map((w) => [w.id, w]));
  const unitWords = unit.wordIds.map((id) => wordById.get(id)).filter(Boolean);
  const { system, user } = buildPrompt(unit, unitWords);
  const schema = buildExerciseSchema();
  model = model || process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  const outPath = path.join(dataDir, 'exercises', `${unit.id}.json`);
  const outExists = await exists(outPath);

  if (dryRun) {
    log(`# DRY RUN - ${unit.id} (${unitWords.length} words), model ${model}, no API call\n`);
    log('## System\n' + system + '\n');
    log('## User\n' + user + '\n');
    const variants = schema.properties.exercises.items.anyOf.map((v) => v.properties.type.enum[0]);
    log(`## Schema: { exercises: Array<anyOf ${variants.join(' | ')}> }`);
    log(JSON.stringify(schema, null, 2));
    log(`\nWould write: ${path.relative(process.cwd(), outPath)}${outExists ? ' (exists; needs --force)' : ''}`);
    return { written: false, warnings: [] };
  }

  if (outExists && !force) {
    throw new Error(`${path.relative(process.cwd(), outPath)} already exists; pass --force to overwrite.`);
  }
  if (!client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY is not set. Copy .env.example to .env and fill it in.');
    }
    client = new Anthropic();
  }

  const message = await client.messages.create({
    model,
    max_tokens: 16000,
    system,
    messages: [{ role: 'user', content: user }],
    output_config: { format: { type: 'json_schema', schema } }
  });
  if (message.stop_reason === 'max_tokens' || message.stop_reason === 'refusal') {
    throw new Error(`Generation stopped early (stop_reason: ${message.stop_reason}).`);
  }
  const text = message.content.find((b) => b.type === 'text')?.text;
  if (!text) throw new Error('Response contained no text block.');
  const exercises = parseModelOutput(unit.id, text);

  // Hard checks only on the new day: shape, ids unique across days, wordIds exist.
  const others = await loadOtherExercises(dataDir, units, unit.id);
  const seenIds = new Map();
  for (const [file, list] of Object.entries(others)) {
    if (Array.isArray(list)) for (const e of list) if (e && typeof e.id === 'string') seenIds.set(e.id, file);
  }
  const errors = validateExerciseFile(unit.id, exercises, {
    wordIdSet: new Set(words.map((w) => w.id)),
    lexemeIdSet: new Set(lexicon.lexemes.map((l) => l.id)),
    seenIds
  });
  if (errors.length > 0) {
    throw new Error(
      `Generated exercises are invalid (${errors.length}); nothing written:\n` + errors.map((e) => `  - ${e}`).join('\n')
    );
  }

  // Problems elsewhere are not this run's fault: report as warnings only.
  const rest = validateDataset({ units, words, lexicon, exercisesByFile: others });
  const warnings = rest.errors.map((e) => `(other data) ${e}`);

  await writeFile(outPath, JSON.stringify(exercises, null, 2) + '\n');
  log(`Wrote ${exercises.length} exercises to ${path.relative(process.cwd(), outPath)}. Review with git diff.`);
  for (const w of warnings) console.warn(`  warning: ${w}`);
  return { written: true, warnings };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await generate(parseArgs(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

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
// Structured outputs do not support numeric/length bounds, so those are enforced afterwards by
// the validator (scripts/validate-data.mjs). The JSON Schema mirrors packages/shared/src/models/unit.model.ts.
import Anthropic from '@anthropic-ai/sdk';
import { readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDataset, validateExercise } from './validate-data.mjs';

const DATA_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../apps/web/public/data'
);
const DEFAULT_MODEL = 'claude-opus-5-5';

const str = { type: 'string' };
const strArray = { type: 'array', items: str };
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
      items: { type: 'array', items: obj({ stimulus: str, answer: str, accepted: strArray }, ['stimulus', 'answer']) }
    }),
    exerciseVariant('gap-fill', {
      items: {
        type: 'array',
        items: obj(
          { textBefore: str, textAfter: str, hint: str, answer: str, accepted: strArray },
          ['textBefore', 'textAfter', 'hint', 'answer']
        )
      }
    }),
    exerciseVariant('multiple-choice', {
      items: {
        type: 'array',
        items: obj({ prompt: str, options: strArray, correctIndex: { type: 'integer' } })
      }
    }),
    exerciseVariant('free-production', {
      minSentences: { type: 'integer' },
      sampleAnswers: strArray,
      checklist: strArray
    }),
    exerciseVariant('speaking', { prompts: strArray, checklist: strArray }),
    exerciseVariant('word-drill', {
      mode: { type: 'string', enum: ['gender', 'translation'] },
      wordIds: strArray
    })
  ];
  // word-drill.wordIds is optional in the TS model
  variants[5].required = ['id', 'type', 'instructions', 'mode'];
  return obj({ exercises: { type: 'array', items: { anyOf: variants } } });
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

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const units = await readJson(path.join(DATA_DIR, 'units.json'));
  const words = await readJson(path.join(DATA_DIR, 'words.json'));
  const unit = units.find((u) => u.day === args.day);
  if (!unit) throw new Error(`No unit with day ${args.day} in units.json`);

  const wordById = new Map(words.map((w) => [w.id, w]));
  const unitWords = unit.wordIds.map((id) => wordById.get(id)).filter(Boolean);
  const { system, user } = buildPrompt(unit, unitWords);
  const schema = buildExerciseSchema();
  const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
  const outPath = path.join(DATA_DIR, 'exercises', `${unit.id}.json`);

  if (args.dryRun) {
    console.log(`# DRY RUN - ${unit.id} (${unitWords.length} words), model ${model}, no API call\n`);
    console.log('## System\n' + system + '\n');
    console.log('## User\n' + user + '\n');
    const variants = schema.properties.exercises.items.anyOf.map((v) => v.properties.type.enum[0]);
    console.log(`## Schema: { exercises: Array<anyOf ${variants.join(' | ')}> }`);
    console.log(JSON.stringify(schema, null, 2));
    console.log(`\nWould write: ${path.relative(process.cwd(), outPath)}${(await exists(outPath)) ? ' (exists; needs --force)' : ''}`);
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not set. Copy .env.example to .env and fill it in.');
  }
  if ((await exists(outPath)) && !args.force) {
    throw new Error(`${path.relative(process.cwd(), outPath)} already exists; pass --force to overwrite.`);
  }

  const client = new Anthropic();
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

  const exercises = normalizeExercises(unit.id, JSON.parse(text).exercises);

  // Validate before writing so a bad generation never lands on disk.
  const errors = exercises.flatMap((e, i) => validateExercise(e, `generated[${i}]`));
  const dataset = {
    units,
    words,
    exercisesByFile: { ...(await loadOtherExercises(units, unit.id)), [unit.id]: exercises }
  };
  errors.push(...validateDataset(dataset).filter((e) => !errors.includes(e)));
  if (errors.length > 0) {
    console.error(`Generated exercises are invalid (${errors.length}); nothing written:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  await writeFile(outPath, JSON.stringify(exercises, null, 2) + '\n');
  console.log(`Wrote ${exercises.length} exercises to ${path.relative(process.cwd(), outPath)}. Review with git diff.`);
}

async function loadOtherExercises(units, exceptId) {
  const result = {};
  for (const u of units) {
    if (u.id === exceptId) continue;
    const p = path.join(DATA_DIR, 'exercises', `${u.id}.json`);
    if (await exists(p)) result[u.id] = await readJson(p);
  }
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

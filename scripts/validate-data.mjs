// Validates apps/web/public/data: units.json, exercises/<unit.id>.json, words.json.
// Shapes mirror packages/shared/src/models/unit.model.ts (keep in sync).
// Usage: pnpm validate:data   (exit code 1 when any error is found)
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../apps/web/public/data'
);

export const EXERCISE_TYPES = [
  'transform',
  'gap-fill',
  'multiple-choice',
  'free-production',
  'speaking',
  'word-drill'
];
export const WORD_DRILL_MODES = ['gender', 'translation'];
export const THEORY_BLOCK_TYPES = ['paragraph', 'example'];

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function checkString(obj, key, where, errors) {
  if (!isNonEmptyString(obj[key])) errors.push(`${where}: "${key}" must be a non-empty string`);
}

function checkStringArray(obj, key, where, errors, { optional = false } = {}) {
  const value = obj[key];
  if (value === undefined && optional) return;
  if (!Array.isArray(value) || value.length === 0) {
    errors.push(`${where}: "${key}" must be a non-empty array of strings`);
    return;
  }
  value.forEach((entry, i) => {
    if (!isNonEmptyString(entry)) errors.push(`${where}: "${key}[${i}]" must be a non-empty string`);
  });
}

function checkOptionalAccepted(item, where, errors) {
  if (item.accepted === undefined) return;
  if (!Array.isArray(item.accepted) || !item.accepted.every(isNonEmptyString)) {
    errors.push(`${where}: "accepted" must be an array of non-empty strings`);
  }
}

function checkItems(exercise, where, errors, validateItem) {
  if (!Array.isArray(exercise.items) || exercise.items.length === 0) {
    errors.push(`${where}: "items" must be a non-empty array`);
    return;
  }
  exercise.items.forEach((item, i) => {
    const at = `${where} items[${i}]`;
    if (!isObject(item)) errors.push(`${at}: must be an object`);
    else validateItem(item, at);
  });
}

/** Returns a list of error strings for one exercise object ([] when valid). */
export function validateExercise(exercise, where = 'exercise') {
  const errors = [];
  if (!isObject(exercise)) return [`${where}: must be an object`];
  checkString(exercise, 'id', where, errors);
  checkString(exercise, 'instructions', where, errors);
  const label = isNonEmptyString(exercise.id) ? `${where} "${exercise.id}"` : where;

  switch (exercise.type) {
    case 'transform':
      checkItems(exercise, label, errors, (item, at) => {
        checkString(item, 'stimulus', at, errors);
        checkString(item, 'answer', at, errors);
        checkOptionalAccepted(item, at, errors);
      });
      break;
    case 'gap-fill':
      checkItems(exercise, label, errors, (item, at) => {
        for (const key of ['textBefore', 'textAfter', 'hint', 'answer']) {
          // textBefore/textAfter may be legitimately empty (gap at sentence edge)
          if (key === 'textBefore' || key === 'textAfter') {
            if (typeof item[key] !== 'string') errors.push(`${at}: "${key}" must be a string`);
          } else checkString(item, key, at, errors);
        }
        checkOptionalAccepted(item, at, errors);
      });
      break;
    case 'multiple-choice':
      checkItems(exercise, label, errors, (item, at) => {
        checkString(item, 'prompt', at, errors);
        checkStringArray(item, 'options', at, errors);
        if (Array.isArray(item.options) && item.options.length < 2) {
          errors.push(`${at}: "options" needs at least 2 entries`);
        }
        if (
          !Number.isInteger(item.correctIndex) ||
          !Array.isArray(item.options) ||
          item.correctIndex < 0 ||
          item.correctIndex >= item.options.length
        ) {
          errors.push(`${at}: "correctIndex" must be an integer index into "options"`);
        }
      });
      break;
    case 'free-production':
      if (!Number.isInteger(exercise.minSentences) || exercise.minSentences <= 0) {
        errors.push(`${label}: "minSentences" must be a positive integer`);
      }
      checkStringArray(exercise, 'sampleAnswers', label, errors);
      checkStringArray(exercise, 'checklist', label, errors);
      break;
    case 'speaking':
      checkStringArray(exercise, 'prompts', label, errors);
      checkStringArray(exercise, 'checklist', label, errors);
      break;
    case 'word-drill':
      if (!WORD_DRILL_MODES.includes(exercise.mode)) {
        errors.push(`${label}: "mode" must be one of ${WORD_DRILL_MODES.join(' | ')}`);
      }
      if (exercise.wordIds !== undefined) checkStringArray(exercise, 'wordIds', label, errors);
      break;
    default:
      errors.push(`${label}: unknown "type" ${JSON.stringify(exercise.type)} (expected ${EXERCISE_TYPES.join(' | ')})`);
  }
  return errors;
}

/** Validates the shape of one unit. */
export function validateUnit(unit, where = 'unit') {
  const errors = [];
  if (!isObject(unit)) return [`${where}: must be an object`];
  checkString(unit, 'id', where, errors);
  const label = isNonEmptyString(unit.id) ? `${where} "${unit.id}"` : where;
  if (!Number.isInteger(unit.day) || unit.day <= 0) errors.push(`${label}: "day" must be a positive integer`);
  if (!Number.isInteger(unit.week) || unit.week <= 0) errors.push(`${label}: "week" must be a positive integer`);
  checkString(unit, 'title', label, errors);
  if (!Array.isArray(unit.grammarSummary)) {
    errors.push(`${label}: "grammarSummary" must be an array`);
  } else {
    unit.grammarSummary.forEach((block, i) => {
      if (!isObject(block) || !THEORY_BLOCK_TYPES.includes(block.type) || !isNonEmptyString(block.text)) {
        errors.push(`${label}: grammarSummary[${i}] must be {type: ${THEORY_BLOCK_TYPES.join('|')}, text: non-empty}`);
      }
    });
  }
  if (!Array.isArray(unit.wordIds)) errors.push(`${label}: "wordIds" must be an array`);
  else if (!unit.wordIds.every(isNonEmptyString)) errors.push(`${label}: "wordIds" must contain non-empty strings`);
  return errors;
}

/** Cross-file checks: unique ids/days, exercise file <-> unit pairing, wordIds exist. */
export function validateDataset({ units, exercisesByFile, words }) {
  const errors = [];
  const wordIdSet = new Set(words.map((w) => w.id));

  const seenDays = new Map();
  const seenUnitIds = new Set();
  for (const unit of units) {
    errors.push(...validateUnit(unit));
    if (seenUnitIds.has(unit.id)) errors.push(`unit "${unit.id}": duplicate unit id`);
    seenUnitIds.add(unit.id);
    if (seenDays.has(unit.day)) errors.push(`unit "${unit.id}": day ${unit.day} already used by "${seenDays.get(unit.day)}"`);
    else seenDays.set(unit.day, unit.id);
    for (const id of Array.isArray(unit.wordIds) ? unit.wordIds : []) {
      if (!wordIdSet.has(id)) errors.push(`unit "${unit.id}": wordId ${id} not found in words.json`);
    }
    if (!(unit.id in exercisesByFile)) errors.push(`unit "${unit.id}": missing exercises/${unit.id}.json`);
  }

  const exerciseIds = new Map();
  for (const [file, exercises] of Object.entries(exercisesByFile)) {
    if (!seenUnitIds.has(file)) errors.push(`exercises/${file}.json: no unit "${file}" in units.json`);
    if (!Array.isArray(exercises)) {
      errors.push(`exercises/${file}.json: must contain an array`);
      continue;
    }
    exercises.forEach((exercise, i) => {
      errors.push(...validateExercise(exercise, `exercises/${file}.json[${i}]`));
      if (isObject(exercise) && isNonEmptyString(exercise.id)) {
        if (exerciseIds.has(exercise.id)) {
          errors.push(`exercise id "${exercise.id}" in ${file} duplicates one in ${exerciseIds.get(exercise.id)}`);
        } else exerciseIds.set(exercise.id, file);
      }
      if (isObject(exercise) && exercise.type === 'word-drill' && Array.isArray(exercise.wordIds)) {
        for (const id of exercise.wordIds) {
          if (!wordIdSet.has(id)) errors.push(`exercise "${exercise.id}": wordId ${id} not found in words.json`);
        }
      }
    });
  }
  return errors;
}

/** Loads all JSON from the data directory. */
export async function loadDataset(dataDir = DATA_DIR) {
  const readJson = async (...parts) => JSON.parse(await readFile(path.join(dataDir, ...parts), 'utf8'));
  const units = await readJson('units.json');
  const words = await readJson('words.json');
  const exercisesByFile = {};
  for (const file of (await readdir(path.join(dataDir, 'exercises'))).sort()) {
    if (file.endsWith('.json')) exercisesByFile[file.slice(0, -5)] = await readJson('exercises', file);
  }
  return { units, words, exercisesByFile };
}

export async function validateDataDir(dataDir = DATA_DIR) {
  return validateDataset(await loadDataset(dataDir));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const dataset = await loadDataset();
    const errors = validateDataset(dataset);
    if (errors.length > 0) {
      console.error(`Data validation failed with ${errors.length} error(s):\n`);
      for (const error of errors) console.error(`  - ${error}`);
      process.exit(1);
    }
    const exerciseCount = Object.values(dataset.exercisesByFile).reduce((n, list) => n + list.length, 0);
    console.log(
      `OK: ${dataset.units.length} units, ${exerciseCount} exercises, ${dataset.words.length} words validated.`
    );
  } catch (error) {
    console.error(`Validation could not run: ${error.message}`);
    process.exit(1);
  }
}

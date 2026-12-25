// Validates apps/web/public/data: units.json, exercises/<unit.id>.json, lexicon.json.
// Shapes mirror packages/shared/src/models/unit.model.ts (keep in sync).
// Usage: pnpm validate:data [--strict]   (exit 1 on errors; --strict also fails on warnings)
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lexemeIssues } from '../apps/api/src/admin/lexeme-rules.ts';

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
// Keep in sync with packages/shared/src/models/lexeme.model.ts.
export const LEXEME_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
export const LEXEME_KINDS = ['word', 'phrase'];
export const PARTS_OF_SPEECH = [
  'noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition',
  'conjunction', 'numeral', 'particle', 'interjection', 'expression'
];
export const THEORY_BLOCK_TYPES = ['paragraph', 'example'];

const BASE_KEYS = ['id', 'type', 'instructions'];
const ALLOWED_KEYS = {
  transform: [...BASE_KEYS, 'items'],
  'gap-fill': [...BASE_KEYS, 'items'],
  'multiple-choice': [...BASE_KEYS, 'items'],
  'free-production': [...BASE_KEYS, 'minSentences', 'sampleAnswers', 'checklist'],
  speaking: [...BASE_KEYS, 'prompts', 'checklist'],
  'word-drill': [...BASE_KEYS, 'mode', 'wordIds']
};
const ALLOWED_ITEM_KEYS = {
  transform: ['stimulus', 'answer', 'accepted'],
  'gap-fill': ['textBefore', 'textAfter', 'hint', 'answer', 'accepted'],
  'multiple-choice': ['prompt', 'options', 'correctIndex']
};

function checkUnknownKeys(obj, allowed, where, errors) {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) errors.push(`${where}: unknown key "${key}"`);
  }
}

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
    else {
      checkUnknownKeys(item, ALLOWED_ITEM_KEYS[exercise.type], at, errors);
      validateItem(item, at);
    }
  });
}

/** Returns a list of error strings for one exercise object ([] when valid). */
export function validateExercise(exercise, where = 'exercise') {
  const errors = [];
  if (!isObject(exercise)) return [`${where}: must be an object`];
  checkString(exercise, 'id', where, errors);
  checkString(exercise, 'instructions', where, errors);
  const label = isNonEmptyString(exercise.id) ? `${where} "${exercise.id}"` : where;
  if (ALLOWED_KEYS[exercise.type]) checkUnknownKeys(exercise, ALLOWED_KEYS[exercise.type], label, errors);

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
  checkUnknownKeys(unit, ['id', 'day', 'week', 'title', 'grammarSummary', 'wordIds'], label, errors);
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

/**
 * Checks one exercises file. `seenIds` (Map id -> file) is shared across files to enforce
 * global id uniqueness and is updated in place.
 */
export function validateExerciseFile(file, exercises, { lexemeIdSet, seenIds }) {
  const errors = [];
  if (!Array.isArray(exercises)) return [`exercises/${file}.json: must contain an array`];
  exercises.forEach((exercise, i) => {
    const where = `exercises/${file}.json[${i}]`;
    errors.push(...validateExercise(exercise, where));
    if (!isObject(exercise)) return;
    if (isNonEmptyString(exercise.id)) {
      if (seenIds.has(exercise.id)) {
        errors.push(`${where}: id "${exercise.id}" duplicates one in ${seenIds.get(exercise.id)}`);
      } else seenIds.set(exercise.id, file);
    }
    if (exercise.type === 'word-drill' && Array.isArray(exercise.wordIds)) {
      for (const id of exercise.wordIds) {
        if (!lexemeIdSet.has(id)) errors.push(`${where}: wordId ${id} not found in lexicon.json`);
      }
    }
  });
  return errors;
}

/** What the rules rely on: known values and lists that are there. */
function validateLexemeShape(lexeme, at) {
  const errors = [];
  if (!LEXEME_LEVELS.includes(lexeme.level)) errors.push(`${at}: "level" must be one of ${LEXEME_LEVELS.join(' | ')}`);
  if (!LEXEME_KINDS.includes(lexeme.kind)) errors.push(`${at}: "kind" must be one of ${LEXEME_KINDS.join(' | ')}`);
  if (!PARTS_OF_SPEECH.includes(lexeme.partOfSpeech)) {
    errors.push(`${at}: "partOfSpeech" must be one of ${PARTS_OF_SPEECH.join(' | ')}`);
  }
  for (const key of ['headword', 'translation']) {
    if (typeof lexeme[key] !== 'string') errors.push(`${at}: "${key}" must be a string`);
  }
  if (!Array.isArray(lexeme.examples) || !lexeme.examples.every(isObject)) errors.push(`${at}: "examples" must be a list of objects`);
  if (!Array.isArray(lexeme.dayIds)) errors.push(`${at}: "dayIds" must be an array`);
  if (lexeme.verb !== undefined && !(isObject(lexeme.verb) && isObject(lexeme.verb.present))) {
    errors.push(`${at}: "verb" must have its forms, "present" among them`);
  }
  return errors;
}

/**
 * Cross-file checks: unique ids/days, exercise file <-> unit pairing, wordIds exist.
 * Returns { errors, warnings }. A unit without an exercises file is only a warning
 * (it is "not generated yet").
 */
export function validateDataset({ units, exercisesByFile, lexicon }) {
  const errors = [];
  const warnings = [];
  if (!Array.isArray(units)) return { errors: ['units.json: must contain an array'], warnings };
  // The app resolves wordIds through the lexicon (WordIndexService), so they must exist there.
  const lexemes = isObject(lexicon) && Array.isArray(lexicon.lexemes) ? lexicon.lexemes : null;
  if (!lexemes) return { errors: ['lexicon.json: must contain {"lexemes": [...]}'], warnings };
  const lexemeIdSet = new Set();
  const seenWords = new Map();
  lexemes.forEach((lexeme, i) => {
    const where = `lexicon.json[${i}]`;
    if (!isObject(lexeme) || !isNonEmptyString(lexeme.id)) return errors.push(`${where}: "id" must be a non-empty string`);
    const at = `${where} "${lexeme.id}"`;
    if (lexemeIdSet.has(lexeme.id)) errors.push(`${where}: duplicate lexeme id "${lexeme.id}"`);
    lexemeIdSet.add(lexeme.id);
    const malformed = validateLexemeShape(lexeme, at);
    if (malformed.length > 0) return errors.push(...malformed);
    // Completeness is judged by the same rules as in the admin.
    for (const { code, severity } of lexemeIssues(lexeme, lexeme.dayIds)) {
      if (severity === 'error') errors.push(`${at}: ${code}`);
    }
    // The database takes a word and part of speech only once.
    const key = `${lexeme.headword} (${lexeme.partOfSpeech})`;
    if (seenWords.has(key)) errors.push(`${at}: ${key} is already there as "${seenWords.get(key)}"`);
    else seenWords.set(key, lexeme.id);
  });

  const seenDays = new Map();
  const seenUnitIds = new Set();
  units.forEach((unit, i) => {
    const where = `units.json[${i}]`;
    errors.push(...validateUnit(unit, where));
    if (!isObject(unit)) return;
    const label = `${where} "${unit.id}"`;
    if (seenUnitIds.has(unit.id)) errors.push(`${label}: duplicate unit id`);
    seenUnitIds.add(unit.id);
    if (seenDays.has(unit.day)) errors.push(`${label}: day ${unit.day} already used by "${seenDays.get(unit.day)}"`);
    else seenDays.set(unit.day, unit.id);
    for (const id of Array.isArray(unit.wordIds) ? unit.wordIds : []) {
      if (!lexemeIdSet.has(id)) errors.push(`${label}: wordId ${id} not found in lexicon.json`);
    }
    if (!(unit.id in exercisesByFile)) warnings.push(`unit "${unit.id}": no exercises/${unit.id}.json yet (not generated)`);
  });

  const seenIds = new Map();
  for (const [file, exercises] of Object.entries(exercisesByFile)) {
    if (!seenUnitIds.has(file)) errors.push(`exercises/${file}.json: no unit "${file}" in units.json`);
    errors.push(...validateExerciseFile(file, exercises, { lexemeIdSet, seenIds }));
  }
  return { errors, warnings };
}

/** Loads all JSON from the data directory; parse errors name the offending file. */
export async function loadDataset(dataDir = DATA_DIR) {
  const readJson = async (...parts) => {
    const file = path.join(dataDir, ...parts);
    try {
      return JSON.parse(await readFile(file, 'utf8'));
    } catch (error) {
      throw new Error(`${parts.join('/')}: ${error.message}`);
    }
  };
  const units = await readJson('units.json');
  const lexicon = await readJson('lexicon.json');
  const exercisesByFile = {};
  // git keeps no empty folder: without exercises there is none.
  const files = await readdir(path.join(dataDir, 'exercises')).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  for (const file of files.sort()) {
    if (file.endsWith('.json')) exercisesByFile[file.slice(0, -5)] = await readJson('exercises', file);
  }
  return { units, lexicon, exercisesByFile };
}

export async function validateDataDir(dataDir = DATA_DIR) {
  return validateDataset(await loadDataset(dataDir));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const strict = process.argv.includes('--strict');
  try {
    const dataset = await loadDataset();
    const { errors, warnings } = validateDataset(dataset);
    for (const warning of warnings) console.warn(`  warning: ${warning}`);
    const failures = strict ? [...errors, ...warnings] : errors;
    if (failures.length > 0) {
      console.error(`Data validation failed with ${failures.length} error(s):\n`);
      for (const error of failures) console.error(`  - ${error}`);
      process.exit(1);
    }
    const exerciseCount = Object.values(dataset.exercisesByFile).reduce(
      (n, list) => n + (Array.isArray(list) ? list.length : 0),
      0
    );
    console.log(
      `OK: ${dataset.units.length} units, ${exerciseCount} exercises, ${dataset.lexicon.lexemes.length} lexemes validated` +
        (warnings.length ? ` (${warnings.length} warning(s)).` : '.')
    );
  } catch (error) {
    console.error(`Validation could not run: ${error.message}`);
    process.exit(1);
  }
}

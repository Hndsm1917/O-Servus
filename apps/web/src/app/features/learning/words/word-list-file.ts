import type { WordGender } from '@o-servus/shared';

import type { OwnWordDraft } from './playlists.service';

/** Why nothing of the file can be used. */
export type FileProblem =
  | 'too-big'
  | 'workbook'
  | 'unreadable'
  | 'empty'
  | 'columns'
  | 'open-quote'
  | 'json'
  | 'too-many';

/** What is wrong with one row. All of them skip the word, except `article`: that one is loaded without it. */
export type RowProblem = 'term' | 'translation' | 'too-long' | 'duplicate' | 'article';

export interface WordListFile {
  words: OwnWordDraft[];
  /** Rows are counted as a spreadsheet does, the row with the names included. */
  problems: { row: number; code: RowProblem }[];
  /** Columns the site has no use for, by their names in the file. */
  unused: string[];
  /** The file is not UTF-8, so letters may be wrong. */
  guessedEncoding: boolean;
}

export interface FileError {
  error: FileProblem;
  row?: number;
}

export const MAX_FILE_BYTES = 2_000_000;
export const MAX_WORDS = 2000;

type Column = 'term' | 'article' | 'plural' | 'translation' | 'example' | 'exampleTranslation' | 'isAustrian';

/** Names of columns after `keyOf`. The names of languages are for tables like "Deutsch | Ungarisch". */
const COLUMN_NAMES: Record<Column, readonly string[]> = {
  term: ['term', 'word', 'german', 'germanword', 'deutsch', 'wort', 'begriff', 'vokabel', 'headword'],
  article: ['article', 'artikel', 'gender', 'genus'],
  plural: ['plural', 'mehrzahl'],
  translation: [
    'translation', 'uebersetzung', 'meaning', 'bedeutung', 'english', 'englisch', 'hungarian', 'ungarisch', 'magyar',
    'romanian', 'rumaenisch', 'romana', 'ukrainian', 'ukrainisch', 'russian', 'russisch', 'turkish', 'tuerkisch'
  ],
  example: ['example', 'beispiel', 'beispielsatz', 'sentence', 'satz'],
  exampleTranslation: [
    'exampletranslation', 'translationoftheexample', 'sentencetranslation', 'beispieluebersetzung',
    'uebersetzungdesbeispiels', 'uebersetzungbeispiel', 'satzuebersetzung'
  ],
  isAustrian: ['austrian', 'isaustrian', 'austria', 'oesterreichisch', 'oesterreich']
};

const COLUMN_BY_NAME = new Map(
  (Object.keys(COLUMN_NAMES) as Column[]).flatMap((column) => COLUMN_NAMES[column].map((name) => [name, column] as const))
);

/** Technical fields of our own export: nobody misses them. */
const SILENT_COLUMNS = ['id', 'createdat'];

/** The same limits as in the admin. */
const MAX_LENGTH = { term: 120, plural: 120, translation: 200, example: 500, exampleTranslation: 500 } as const;
const TEXTS = Object.keys(MAX_LENGTH) as (keyof typeof MAX_LENGTH)[];

const ARTICLES = new Map<string, WordGender>([
  ['der', 'der'], ['die', 'die'], ['das', 'das'], ['m', 'der'], ['f', 'die'], ['n', 'das']
]);
const NO = ['', 'no', 'nein', 'false', 'falsch', '0', 'n'];

interface Table {
  rows: string[][];
  /** Number of `rows[0]` in the file as the reader sees it. */
  firstRow: number;
}

/** Turns a CSV file (or our own JSON) into words. Nothing is stored and nothing leaves the browser. */
export function readWordList(bytes: ArrayBuffer): WordListFile | FileError {
  if (bytes.byteLength > MAX_FILE_BYTES) return { error: 'too-big' };
  if (isWorkbook(bytes)) return { error: 'workbook' };

  const { text, guessed } = decode(bytes);
  if (text.includes('\0')) return { error: 'unreadable' };
  if (!text.trim()) return { error: 'empty' };

  const table = /^\s*[[{]/.test(text) ? tableFromJson(text) : tableFromCsv(text);
  if ('error' in table) return table;

  const words = wordsOf(table);
  return 'error' in words ? words : { ...words, guessedEncoding: guessed };
}

/** Excel, LibreOffice and Numbers save a zip archive, old Excel its own format. */
function isWorkbook(bytes: ArrayBuffer): boolean {
  const start = [...new Uint8Array(bytes.slice(0, 4))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return start === '504b0304' || start === 'd0cf11e0';
}

/** "CSV" of a German Excel is Windows-1252, its "Unicode text" is UTF-16, the others write UTF-8. */
function decode(bytes: ArrayBuffer): { text: string; guessed: boolean } {
  const [first, second] = new Uint8Array(bytes.slice(0, 2));
  if (first === 0xff && second === 0xfe) return { text: new TextDecoder('utf-16le').decode(bytes), guessed: false };
  if (first === 0xfe && second === 0xff) return { text: new TextDecoder('utf-16be').decode(bytes), guessed: false };
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), guessed: false };
  } catch {
    return { text: new TextDecoder('windows-1252').decode(bytes), guessed: true };
  }
}

function tableFromJson(text: string): Table | FileError {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { error: 'json' };
  }
  const items: unknown = Array.isArray(value) ? value : (value as { ownWords?: unknown }).ownWords;
  if (!Array.isArray(items)) return { error: 'columns' };

  const records = items.map((item: unknown) => (typeof item === 'object' && item !== null ? item : {}));
  const names = [...new Set(records.flatMap((record) => Object.keys(record)))];
  const cell = (item: unknown): string => (['string', 'number', 'boolean'].includes(typeof item) ? String(item) : '');
  return {
    rows: [names, ...records.map((record) => names.map((name) => cell((record as Record<string, unknown>)[name])))],
    // The names are not in the file as a row, so the first record is number 1.
    firstRow: 0
  };
}

function tableFromCsv(text: string): Table | FileError {
  // Excel writes this line for itself and does not show it as a row.
  const separator = /^sep=(.)\r?\n/i.exec(text);
  const body = separator ? text.slice(separator[0].length) : text;

  const tables = (separator ? [separator[1]] : [';', '\t', ',']).map((delimiter) => splitCsv(body, delimiter));
  // The right delimiter is the one that finds the names of the columns, or else the most columns.
  const score = ({ rows: [head = []] }: { rows: string[][] }): number => columnsOf(head).size * 1000 + head.length;
  const best = tables.reduce((winner, table) => (score(table) > score(winner) ? table : winner));
  return best.openQuote === null ? { rows: best.rows, firstRow: 1 } : { error: 'open-quote', row: best.openQuote };
}

/** RFC 4180: a cell in quotes may hold the delimiter, line breaks and doubled quotes. */
function splitCsv(text: string, delimiter: string): { rows: string[][]; openQuote: number | null } {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;

  const endRow = (): void => {
    rows.push([...row, cell]);
    row = [];
    cell = '';
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoted = false;
    } else if (char === '"' && cell === '') quoted = true;
    else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      endRow();
    } else cell += char;
  }
  // The rest of the file is inside this cell.
  const openQuote = quoted ? rows.length + 1 : null;
  if (cell || row.length > 0) endRow();
  return { rows, openQuote };
}

/** "Übersetzung", "uebersetzung" and "Example translation" as one spelling without spaces and accents. */
function keyOf(name: string): string {
  return name
    .normalize('NFC')
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function columnsOf(names: readonly string[]): Map<Column, number> {
  const columns = new Map<Column, number>();
  names.forEach((name, index) => {
    const column = COLUMN_BY_NAME.get(keyOf(name));
    if (column && !columns.has(column)) columns.set(column, index);
  });
  return columns;
}

function wordsOf({ rows, firstRow }: Table): Omit<WordListFile, 'guessedEncoding'> | FileError {
  const start = rows.findIndex((row) => row.some((cell) => tidy(cell)));
  if (start < 0) return { error: 'empty' };

  const names = rows[start];
  let columns = columnsOf(names);
  let firstWord = start + 1;
  if (columns.size === 0 && names.length > 1 && names.every((name, index) => index < 2 === !!tidy(name))) {
    // Two columns without names, as vocabulary apps export them.
    columns = new Map([['term', 0], ['translation', 1]]);
    firstWord = start;
  }
  if (!columns.has('term') || !columns.has('translation')) return { error: 'columns' };

  const words: OwnWordDraft[] = [];
  const problems: WordListFile['problems'] = [];
  const seen = new Set<string>();

  rows.slice(firstWord).forEach((row, index) => {
    if (!row.some((cell) => tidy(cell))) return;
    const { word, problem } = wordOf((column) => tidy(row[columns.get(column) ?? -1] ?? ''));
    const key = JSON.stringify([word.article, word.term, word.translation]);
    const code = problem ?? (seen.has(key) ? 'duplicate' : null);
    if (code) problems.push({ row: firstRow + firstWord + index, code });
    if (code && code !== 'article') return;
    seen.add(key);
    words.push(word);
  });

  if (words.length > MAX_WORDS) return { error: 'too-many' };
  const used = new Set(columns.values());
  const unused = firstWord === start ? [] : names.map(tidy).filter(
    (name, index) => name && !used.has(index) && !SILENT_COLUMNS.includes(keyOf(name))
  );
  return { words, problems, unused };
}

function wordOf(cell: (column: Column) => string): { word: OwnWordDraft; problem: RowProblem | null } {
  const typedArticle = cell('article');
  let article = ARTICLES.get(typedArticle.toLowerCase()) ?? null;
  let term = cell('term');

  // "die Semmel" in one cell. Only before one word with a capital letter: "das passt schon" is a phrase.
  const together = /^(der|die|das) (\p{Lu}\S*)$/u.exec(term);
  if (together && (article === null || article === together[1])) {
    article = ARTICLES.get(together[1]) ?? null;
    term = together[2];
  }

  const example = cell('example') || null;
  const word: OwnWordDraft = {
    term,
    translation: cell('translation'),
    article,
    plural: cell('plural') || null,
    example,
    exampleTranslation: (example && cell('exampleTranslation')) || null,
    isAustrian: !NO.includes(cell('isAustrian').toLowerCase())
  };

  let problem: RowProblem | null = null;
  if (!word.term) problem = 'term';
  else if (!word.translation) problem = 'translation';
  else if (TEXTS.some((name) => (word[name]?.length ?? 0) > MAX_LENGTH[name])) problem = 'too-long';
  else if (typedArticle && !article) problem = 'article';
  return { word, problem };
}

/** One line without invisible characters; a lone dash means "nothing". */
function tidy(cell: string): string {
  const text = cell
    .replace(/[\u00ad\u200b\ufeff]/g, '')
    .normalize('NFC')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();
  return /^[-–—]$/.test(text) ? '' : text;
}

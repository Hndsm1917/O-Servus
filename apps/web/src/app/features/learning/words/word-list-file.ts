import type { WordGender } from '@o-servus/shared';

import type { OwnWordDraft } from './playlists.service';
import { isDash, oneLine, unguarded, WITH_ARTICLE } from './word-list-cell';

/** Why nothing of the file can be used. */
export type FileProblem =
  | 'too-big'
  | 'workbook'
  | 'unreadable'
  | 'empty'
  | 'columns'
  | 'json'
  | 'too-many';

/** Why a row gives no word. */
type Skipped = 'names' | 'term' | 'translation' | 'too-long' | 'extra' | 'duplicate';
/** What was left out of a word that is added all the same, or looks wrong in it. */
type Remark = 'article' | 'articles' | 'austrian' | 'example' | 'lines' | 'nested';
export type RowProblem = Skipped | Remark;

export interface WordListFile {
  words: OwnWordDraft[];
  /** Rows are counted as a spreadsheet does, the row with the names included. */
  problems: { row: number; code: RowProblem }[];
  /** How many of these rows give no word. */
  skipped: number;
  /** Columns the site has no use for: by their names, or by their letters in a spreadsheet. */
  unused: string[];
  /** The first row names the columns. If not, it is a word as well. */
  named: boolean;
  /** The file is not UTF-8, so letters may be wrong. */
  guessedEncoding: boolean;
}

export interface FileError {
  error: FileProblem;
}

export const MAX_FILE_BYTES = 2_000_000;
export const MAX_WORDS = 2000;

export type WordListColumn = 'term' | 'article' | 'plural' | 'translation' | 'example' | 'exampleTranslation' | 'isAustrian';

/**
 * Names of columns after `keyOf`. The names of languages are for tables like
 * "Deutsch | Ungarisch". "Österreich" is not among them: such a column holds the
 * Austrian word itself, which has no place of its own here.
 */
const COLUMN_NAMES: Record<WordListColumn, readonly string[]> = {
  term: ['term', 'word', 'german', 'germanword', 'deutsch', 'de', 'wort', 'begriff', 'vokabel', 'headword', 'front', 'vorderseite'],
  article: ['article', 'artikel', 'gender', 'genus'],
  plural: ['plural', 'mehrzahl'],
  translation: [
    'translation', 'uebersetzung', 'meaning', 'bedeutung', 'back', 'rueckseite',
    'english', 'englisch', 'en', 'hungarian', 'ungarisch', 'magyar', 'hu', 'romanian', 'rumaenisch', 'romana', 'ro',
    'ukrainian', 'ukrainisch', 'uk', 'russian', 'russisch', 'ru', 'turkish', 'tuerkisch', 'tr'
  ],
  example: ['example', 'beispiel', 'beispielsatz', 'sentence', 'satz'],
  exampleTranslation: [
    'exampletranslation', 'translationoftheexample', 'sentencetranslation', 'beispieluebersetzung',
    'uebersetzungdesbeispiels', 'uebersetzungbeispiel', 'satzuebersetzung'
  ],
  isAustrian: ['austrian', 'isaustrian', 'oesterreichisch']
};

const COLUMN_BY_NAME = new Map(
  (Object.keys(COLUMN_NAMES) as WordListColumn[]).flatMap((column) => COLUMN_NAMES[column].map((name) => [name, column] as const))
);

/** Technical fields of our own export: nobody misses them. */
const SILENT_COLUMNS = ['id', 'createdat'];

/** The same limits as in the admin. A longer text is a sign of rows that have run into each other. */
const MAX_LENGTH = { term: 120, plural: 120, translation: 200, example: 500, exampleTranslation: 500 } as const;
const TEXTS = Object.keys(MAX_LENGTH) as (keyof typeof MAX_LENGTH)[];

const ARTICLES = new Map<string, WordGender>([
  ['der', 'der'], ['die', 'die'], ['das', 'das'], ['m', 'der'], ['f', 'die'], ['n', 'das']
]);
const YES = ['yes', 'ja', 'true', 'wahr', '1', 'x', 'y', 'j', '✓', '✔'];
const NO = ['', 'no', 'nein', 'false', 'falsch', '0', 'n'];

/** Best first when the rows do not decide: a tab is hardly ever part of a text. */
const DELIMITERS = ['\t', ';', ','];
const ANKI_DELIMITERS: Record<string, string> = { tab: '\t', semicolon: ';', comma: ',', pipe: '|', colon: ':' };

interface Table {
  rows: string[][];
  /** Number of `rows[0]` in the file as the reader sees it. */
  firstRow: number;
  /** Null for JSON: its fields always have names, and its texts cannot run into each other. */
  delimiter: string | null;
  /** The cells are HTML, as Anki can write them. */
  html?: boolean;
  /** An apostrophe in front of a text can be ours, see `guarded`. */
  guards?: boolean;
  /** Indexes of the rows with a list or an object where a text belongs. */
  nested?: ReadonlySet<number>;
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
  const isNested = (item: unknown): boolean => typeof item === 'object' && item !== null;
  return {
    rows: [names, ...records.map((record) => names.map((name) => cell((record as Record<string, unknown>)[name])))],
    // The names are not in the file as a row, so the first record is number 1.
    firstRow: 0,
    delimiter: null,
    nested: new Set(records.flatMap((record, index) => (Object.values(record).some(isNested) ? index + 1 : [])))
  };
}

function tableFromCsv(text: string): Table {
  // Excel writes this line for itself and does not show it as a row.
  const excel = /^sep=(.)\r?\n/i.exec(text);
  if (excel) return { rows: splitCsv(text.slice(excel[0].length), excel[1]), firstRow: 1, delimiter: excel[1], guards: true };

  // Anki starts with lines like "#separator:tab" and "#html:true".
  const anki = /^(?:#[a-z][a-z ]*:.*(?:\r\n|\r|\n))+/i.exec(text)?.[0] ?? '';
  const named = /^#separator:(.+?)\s*$/im.exec(anki)?.[1].toLowerCase() ?? '';
  const delimiter = ANKI_DELIMITERS[named] ?? (named.length === 1 ? named : null);

  const body = text.slice(anki.length);
  const tables = (delimiter ? [delimiter] : DELIMITERS).map((candidate) => {
    const rows = splitCsv(body, candidate);
    return { rows, delimiter: candidate, fit: fit(rows) };
  });
  return {
    ...tables.reduce((best, table) => (table.fit > best.fit ? table : best)),
    firstRow: 1 + (anki.match(/\r\n|\r|\n/g)?.length ?? 0),
    html: /^#html:true\s*$/im.test(anki),
    guards: !anki
  };
}

/** How well a delimiter explains the file: by the names of the columns, or else by rows of exactly two cells. */
function fit(rows: string[][]): number {
  const columns = columnsOf(rows.find(hasText) ?? []);
  if (isHeader(columns)) return 1_000_000 * columns.size;
  return rows.filter(isPair).length;
}

/** One known name is not enough: "zurück;back" is a word with its translation. */
const isHeader = (columns: Map<WordListColumn, number>): boolean => columns.has('term') && columns.has('translation');
const hasText = (row: string[]): boolean => row.some((cell) => tidy(cell));
const isPair = (row: string[]): boolean => row.length > 1 && row.every((cell, index) => index < 2 === !!tidy(cell));

/** RFC 4180: a cell in quotes may hold the delimiter, line breaks and doubled quotes. Spaces around it are allowed. */
function splitCsv(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const quoted = char === '"' && !cell.trim() ? quotedCell(text, i, delimiter) : null;
    if (quoted) {
      cell = quoted.cell;
      i = quoted.end;
    } else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      rows.push([...row, cell]);
      row = [];
      cell = '';
    } else cell += char;
  }
  if (cell || row.length > 0) rows.push([...row, cell]);
  return rows;
}

/**
 * The cell that opens at `start`, or null if this quotation mark is only a
 * character, as in `"Servus" sagen` or `" (inch)`: then the closing one is not the
 * end of a cell. Taking it for an opening one would swallow the rows that follow.
 */
function quotedCell(text: string, start: number, delimiter: string): { cell: string; end: number } | null {
  let end = text.indexOf('"', start + 1);
  while (end >= 0 && text[end + 1] === '"') end = text.indexOf('"', end + 2);
  if (end < 0) return null;

  let next = end + 1;
  while (text[next] === ' ') next++;
  if (![undefined, delimiter, '\n', '\r'].includes(text[next])) return null;
  return { cell: text.slice(start + 1, end).replace(/""/g, '"'), end: next - 1 };
}

/** One spelling without spaces, accents and signs: "Übersetzung (Beispiel)" is "uebersetzungbeispiel". */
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

function columnsOf(names: readonly string[]): Map<WordListColumn, number> {
  const columns = new Map<WordListColumn, number>();
  // Whole names first: "Übersetzung (Beispielsatz)" is not the translation if there is an "Übersetzung".
  for (const columnOf of [(name: string) => COLUMN_BY_NAME.get(keyOf(name)), columnBesideBrackets]) {
    names.forEach((name, index) => {
      const column = columnOf(name);
      if (column && !columns.has(column) && ![...columns.values()].includes(index)) columns.set(column, index);
    });
  }
  return columns;
}

/** "Wort (Singular)" is the word, "Beispiel (Ungarisch)" the translation of the example. */
function columnBesideBrackets(name: string): WordListColumn | undefined {
  const brackets = /\(([^)]*)\)|\[([^\]]*)\]/.exec(name);
  if (!brackets) return undefined;

  const column = COLUMN_BY_NAME.get(keyOf(name.replace(brackets[0], '')));
  const inside = COLUMN_BY_NAME.get(keyOf(brackets[1] ?? brackets[2]));
  return column === 'example' && inside === 'translation' ? 'exampleTranslation' : column;
}

function wordsOf({ rows, firstRow, delimiter, html, guards, nested }: Table): Omit<WordListFile, 'guessedEncoding'> | FileError {
  const start = rows.findIndex(hasText);
  if (start < 0) return { error: 'empty' };

  const line = (cell: string): string => oneLine(html ? plainText(cell) : cell);
  const names = rows[start].map((cell) => tidy(line(cell)));
  const found = columnsOf(names);
  const named = isHeader(found);
  if (!named && !(delimiter && isPair(names))) return { error: 'columns' };
  // Two columns without names, as vocabulary apps save them.
  const columns = named ? found : new Map<WordListColumn, number>([['term', 0], ['translation', 1]]);

  const words: OwnWordDraft[] = [];
  const problems: WordListFile['problems'] = [];
  let skippedRows = 0;
  const seen = new Set<string>();
  const used = new Set(columns.values());
  const required = [columns.get('term'), columns.get('translation')];
  const filled = new Set<number>();

  rows.forEach((row, index) => {
    if (index < (named ? start + 1 : start) || !hasText(row) || words.length > MAX_WORDS) return;
    const report = (code: RowProblem): number => problems.push({ row: firstRow + index, code });
    const skip = (code: Skipped): number => {
      skippedRows++;
      return report(code);
    };
    const lines = row.map(line);
    const cells = lines.map(tidy);

    if (nested?.has(index)) report('nested');
    if (delimiter && row.some((cell, column) => mayHoldRows(cell, delimiter, required.includes(column) ? 2 : row.length))) {
      report('lines');
    }
    if (named && names.every((name, column) => name === (cells[column] ?? ''))) return skip('names');
    // A delimiter inside a text without quotes: everything after it is in the wrong column.
    if (cells.slice(names.length).some(Boolean)) return skip('extra');

    const { word, skipped, remarks } = wordOf((column) => lines[columns.get(column) ?? -1] ?? '', !!guards);
    // The whole word: another example is another row, and nobody wants to lose it.
    const key = JSON.stringify(word);
    if (skipped) return skip(skipped);
    if (seen.has(key)) return skip('duplicate');

    seen.add(key);
    cells.forEach((cell, column) => cell && filled.add(column));
    remarks.forEach(report);
    return words.push(word);
  });
  if (words.length > MAX_WORDS) return { error: 'too-many' };

  const unused = names.flatMap((name, column) => {
    if (used.has(column) || SILENT_COLUMNS.includes(keyOf(name))) return [];
    return name || (filled.has(column) ? letterOf(column) : []);
  });
  return { words, problems, skipped: skippedRows, unused, named };
}

/**
 * Two stray quotation marks join all rows between them into one cell. It has line
 * breaks then, and as many delimiters as the rows it has taken in. In the word and
 * the translation one is enough to ask: a sentence hardly ever stands there.
 */
function mayHoldRows(cell: string, delimiter: string, cellsInRow: number): boolean {
  return /[\r\n]/.test(cell) && cell.split(delimiter).length >= Math.max(2, cellsInRow);
}

/** "C" for the third column, as a spreadsheet calls it. */
const letterOf = (column: number): string => (column < 26 ? String.fromCharCode(65 + column) : `#${column + 1}`);

interface ReadWord {
  word: OwnWordDraft;
  skipped: Skipped | null;
  remarks: Remark[];
}

function wordOf(line: (column: WordListColumn) => string, guards: boolean): ReadWord {
  const remarks: Remark[] = [];
  const guardedText = (column: WordListColumn): string | null =>
    guards ? unguarded(line(column), column === 'term') : null;
  const cell = (column: WordListColumn): string => guardedText(column) ?? tidy(line(column));
  const typedArticle = cell('article').toLowerCase();
  let article = ARTICLES.get(typedArticle) ?? null;
  let term = cell('term');

  // A dash says that there is no article: "die Eltern" is a plural and not feminine.
  const isWhole = isDash(line('article')) || guardedText('term') !== null;
  const together = isWhole ? null : WITH_ARTICLE.exec(term);
  if (together) {
    if (article && article !== together[1]) remarks.push('articles');
    article ??= ARTICLES.get(together[1]) ?? null;
    term = together[2];
  }

  const example = cell('example') || null;
  const exampleTranslation = cell('exampleTranslation') || null;
  const austrian = cell('isAustrian').toLowerCase();
  const word: OwnWordDraft = {
    term,
    translation: cell('translation'),
    article,
    plural: cell('plural') || null,
    example,
    exampleTranslation,
    isAustrian: YES.includes(austrian)
  };

  if (typedArticle && !article) remarks.push('article');
  if (![...YES, ...NO].includes(austrian)) remarks.push('austrian');
  if (exampleTranslation && !example) remarks.push('example');

  let skipped: Skipped | null = null;
  if (!word.term) skipped = 'term';
  else if (!word.translation) skipped = 'translation';
  else if (TEXTS.some((name) => (word[name]?.length ?? 0) > MAX_LENGTH[name])) skipped = 'too-long';
  return { word, skipped, remarks };
}

/** What HTML shows. The parsed document is inert: nothing in it runs or loads. */
function plainText(html: string): string {
  if (!/[<&]/.test(html)) return html;
  const lines = html.replace(/<(?:br|\/?(?:div|p|li))\b/gi, ' $&');
  return new DOMParser().parseFromString(lines, 'text/html').body.textContent ?? '';
}

/** One line; a lone dash means "nothing". */
function tidy(cell: string): string {
  const text = oneLine(cell);
  return isDash(text) ? '' : text;
}

import type { OwnWordDraft } from './playlists.service';
import type { WordListColumn } from './word-list-file';

export interface WordListNames {
  /** `readWordList` has to know them, see `COLUMN_NAMES` there. */
  columns: Record<WordListColumn, string>;
  yes: string;
}

/** The order of the columns in the file, the same as in the sample. */
const COLUMNS: readonly WordListColumn[] = [
  'term',
  'article',
  'plural',
  'translation',
  'example',
  'exampleTranslation',
  'isAustrian'
];

/** With it Excel takes the file for UTF-8 and keeps the umlauts. */
const BYTE_ORDER_MARK = '﻿';
/** What a German Excel expects. The others look at the file first. */
const DELIMITER = ';';

/** A table that `readWordList` reads again without a loss. Unfinished words are in it as well. */
export function wordListCsv(words: readonly OwnWordDraft[], { columns, yes }: WordListNames): string {
  const rows = words.map((word) =>
    COLUMNS.map((column) => (column === 'isAustrian' ? (word.isAustrian ? yes : '') : (word[column] ?? '')))
  );
  const table = [COLUMNS.map((column) => columns[column]), ...rows];
  return BYTE_ORDER_MARK + table.map((row) => `${row.map(cellOf).join(DELIMITER)}\r\n`).join('');
}

/** The name of the list as the name of a file: without the characters that Windows does not allow. */
export function wordListFileName(title: string, fallback: string): string {
  const name = title
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[ .]+|[ .]+$/g, '');
  return `${[...name].slice(0, 100).join('') || fallback}.csv`;
}

function cellOf(value: string): string {
  const text = value.trim();
  // A spreadsheet would calculate "=1+1" and show an error for "-chen". The apostrophe
  // makes it a text, and `readWordList` takes it off again.
  const safe = /^'*[=+\-@]/.test(text) ? `'${text}` : text;
  return /["\r\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

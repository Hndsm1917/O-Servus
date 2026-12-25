import type { OwnWordDraft } from './playlists.service';
import { guarded, oneLine, WITH_ARTICLE } from './word-list-cell';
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
/** What a German Excel expects. With other regional settings all columns can end up in one. */
const DELIMITER = ';';

/**
 * A table that `readWordList` reads again. Unfinished words are in it as well, rows
 * without any text are not.
 */
export function wordListCsv(words: readonly OwnWordDraft[], { columns, yes }: WordListNames): string {
  const rows = words.map((word) => cellsOf(word, yes)).filter((cells) => cells.some(Boolean));
  const table = [COLUMNS.map((column) => columns[column]), ...rows];
  return BYTE_ORDER_MARK + table.map((cells) => `${cells.map(quoted).join(DELIMITER)}\r\n`).join('');
}

/** The name of the list as the name of a file: without the characters that Windows does not allow. */
export function wordListFileName(title: string, fallback: string): string {
  const name = title
    .replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[ .]+|[ .]+$/g, '');
  return `${[...name].slice(0, 100).join('') || fallback}.csv`;
}

function cellsOf(word: OwnWordDraft, yes: string): string[] {
  // "die Eltern" without an article. The dash is easier to read in a spreadsheet than a guard.
  const isPlain = !word.article && WITH_ARTICLE.test(oneLine(word.term));

  return COLUMNS.map((column) => {
    if (column === 'isAustrian') return word.isAustrian ? yes : '';
    if (column === 'article') return word.article ?? (isPlain ? '–' : '');
    const text = oneLine(word[column] ?? '');
    return column === 'term' && isPlain ? text : guarded(text, column === 'term');
  });
}

const quoted = (cell: string): string => (/[";]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell);

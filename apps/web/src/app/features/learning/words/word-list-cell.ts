// The two directions of one table belong together: what `readWordList` would take for
// something else, `wordListCsv` has to mark.

/** "die Semmel" in one cell. Only before one word with a capital letter: "das passt schon" is a phrase. */
export const WITH_ARTICLE = /^(der|die|das) (\p{Lu}\S*)$/u;

/** One line without invisible characters. */
export function oneLine(text: string): string {
  return text
    .replace(/[\u00ad\u200b\ufeff]/g, '')
    .normalize('NFC')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim();
}

/** People write a lone dash where a table has nothing to say. */
export const isDash = (text: string): boolean => /^[-–—]$/.test(text);

/** A spreadsheet calculates "=1+1" and shows an error for "-chen". */
const isMistaken = (text: string, isTerm: boolean): boolean =>
  /^[=+\-@]/.test(text) || isDash(text) || (isTerm && WITH_ARTICLE.test(text));

const needsGuard = (text: string, isTerm: boolean): boolean =>
  isMistaken(text, isTerm) || unguarded(text, isTerm) !== null;

/** An apostrophe in front means "take this text as it is". Two of them, if the text has one of its own. */
export function guarded(text: string, isTerm: boolean): string {
  if (!needsGuard(text, isTerm)) return text;
  return (text.includes("'") ? "''" : "'") + text;
}

/** The text behind the guard, or null if there is none: in `'-ung' als Endung` it is a quotation mark. */
export function unguarded(cell: string, isTerm: boolean): string | null {
  if (!cell.startsWith("'")) return null;
  const isDouble = cell.startsWith("''");
  const text = cell.slice(isDouble ? 2 : 1);
  if (!isDouble && text.includes("'")) return null;
  return needsGuard(text, isTerm) ? text : null;
}

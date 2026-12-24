import { rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Database } from '../database/create-db.js';
import { currentLexicon, currentUnits, readSnapshot } from '../database/snapshot.js';

/**
 * The files belong together: `units.json` names words of `lexicon.json`. Both
 * are written in full next to the old ones before the first is replaced.
 */
async function replaceFiles(dataDir: string, contents: Record<string, unknown>): Promise<void> {
  const files = Object.entries(contents).map(([name, value]) => {
    const target = path.join(dataDir, name);
    return { target, temporary: `${target}.tmp`, text: `${JSON.stringify(value, null, 2)}\n` };
  });
  const written: string[] = [];
  try {
    for (const { temporary, text } of files) {
      await writeFile(temporary, text);
      written.push(temporary);
    }
    for (const { target, temporary } of files) await rename(temporary, target);
  } finally {
    for (const temporary of written) await rm(temporary, { force: true });
  }
}

/** Writes the current release into the files of the site and returns what it held. */
export async function exportRelease(db: Database, dataDir: string): Promise<{ lexemes: number; units: number }> {
  const release = await readSnapshot(db, async (trx) => {
    const [lexicon, units] = [await currentLexicon(trx), await currentUnits(trx)];
    return lexicon && units ? { lexicon, units } : null;
  });
  if (!release) throw new Error('Nothing has been published yet, so the files were not changed.');

  await replaceFiles(dataDir, { 'lexicon.json': release.lexicon, 'units.json': release.units });
  return { lexemes: release.lexicon.lexemes.length, units: release.units.length };
}

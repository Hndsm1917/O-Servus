import { rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Database } from '../database/create-db.js';
import { currentLexicon, currentUnits, readSnapshot } from '../database/snapshot.js';

/** Never leaves a half-written file behind for the site to load. */
async function replaceJson(file: string, value: unknown): Promise<void> {
  const temporary = `${file}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`);
  await rename(temporary, file);
}

/** Writes the current release into the files of the site and returns what it held. */
export async function exportRelease(db: Database, dataDir: string): Promise<{ lexemes: number; units: number }> {
  const release = await readSnapshot(db, async (trx) => {
    const [lexicon, units] = [await currentLexicon(trx), await currentUnits(trx)];
    return lexicon && units ? { lexicon, units } : null;
  });
  if (!release) throw new Error('Nothing has been published yet, so the files were not changed.');

  await replaceJson(path.join(dataDir, 'lexicon.json'), release.lexicon);
  await replaceJson(path.join(dataDir, 'units.json'), release.units);
  return { lexemes: release.lexicon.lexemes.length, units: release.units.length };
}

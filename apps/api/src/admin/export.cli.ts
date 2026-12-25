import { loadConfig } from '../config/app-config.js';
import { createDb } from '../database/create-db.js';
import { defaultDataDir } from '../seed/seed-source.js';
import { exportRelease } from './export.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const dataDir = process.argv[2] ?? config.contentDataDir ?? defaultDataDir();
  const db = createDb(config.databaseUrl, config.dbConnectionTimeoutMs);
  try {
    const { lexemes, units } = await exportRelease(db, dataDir);
    console.log(`Exported the current release to ${dataDir}: ${lexemes} words, ${units} days.`);
    console.log('Next: pnpm validate:data, then look at the git diff before committing.');
  } finally {
    await db.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

import { loadConfig } from '../config/app-config.js';
import { createDb } from '../database/create-db.js';
import { SeedRepository } from './seed.repository.js';
import { defaultDataDir, readSeedSource } from './seed-source.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const dataDir = process.argv[2] ?? config.contentDataDir ?? defaultDataDir();
  const source = await readSeedSource(dataDir);

  const db = createDb(config.databaseUrl, config.dbConnectionTimeoutMs);
  try {
    const report = await new SeedRepository(db).seed(source);
    const changed = Object.values(report.written).reduce((a, b) => a + b, 0);
    const removed = Object.values(report.deleted).reduce((a, b) => a + b, 0);
    console.log(`Seeded from ${dataDir}: ${changed} rows written, ${removed} removed.`);
    for (const [table, count] of Object.entries(report.counts)) {
      console.log(
        `  ${table.padEnd(30)} ${String(count).padStart(5)}  (written ${report.written[table]}, removed ${report.deleted[table]})`,
      );
    }
  } finally {
    await db.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

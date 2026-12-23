import { loadConfig } from '../config/app-config.js';
import { createDb } from './create-db.js';
import { migrateDownOne, migrateToLatest, migrateToZero } from './migrate.js';

const COMMANDS = {
  up: migrateToLatest,
  down: migrateDownOne,
  reset: async (db: Parameters<typeof migrateToLatest>[0]) => [
    ...(await migrateToZero(db)),
    ...(await migrateToLatest(db)),
  ],
} as const;

async function main(): Promise<void> {
  const name = process.argv[2] ?? '';
  if (!(name in COMMANDS)) {
    console.error(`Usage: cli.js <${Object.keys(COMMANDS).join('|')}>`);
    process.exitCode = 2;
    return;
  }
  const command = COMMANDS[name as keyof typeof COMMANDS];
  const db = (() => {
    const config = loadConfig();
    return createDb(config.databaseUrl, config.dbConnectionTimeoutMs);
  })();
  try {
    const applied = await command(db);
    console.log(applied.length > 0 ? applied.join('\n') : 'Nothing to do.');
  } finally {
    await db.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  if (error instanceof Error && error.cause instanceof Error) console.error(error.cause.message);
  process.exitCode = 1;
});

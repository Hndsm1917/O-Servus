import { loadConfig } from '../config/app-config.js';
import { countEdits } from './content-lock.js';
import { createDb, type Database } from './create-db.js';
import { migrateDownOne, migrateToLatest, migrateToZero } from './migrate.js';

const COMMANDS = {
  up: migrateToLatest,
  down: migrateDownOne,
  reset: async (db: Parameters<typeof migrateToLatest>[0]) => [
    ...(await migrateToZero(db)),
    ...(await migrateToLatest(db)),
  ],
} as const;

/** `down` and `reset` drop tables. Work done in the admin exists nowhere else until it is exported. */
async function assertNothingToLose(db: Database): Promise<void> {
  // Before 0003_admin there are no such tables and nothing to protect.
  const tables = await db.introspection.getTables();
  if (!tables.some(({ name }) => name === 'lexeme_drafts')) return;
  const edits = await countEdits(db);
  if (!edits) return;
  throw new Error(
    `This database holds work done in the admin (${edits.drafts} drafts, ${edits.releases} releases). ` +
      'Nothing was changed. Add --force to delete it anyway.',
  );
}

async function main(): Promise<void> {
  const name = process.argv[2] ?? '';
  if (!(name in COMMANDS)) {
    console.error(`Usage: cli.js <${Object.keys(COMMANDS).join('|')}> [--force]`);
    process.exitCode = 2;
    return;
  }
  const command = COMMANDS[name as keyof typeof COMMANDS];
  const db = (() => {
    const config = loadConfig();
    return createDb(config.databaseUrl, config.dbConnectionTimeoutMs);
  })();
  try {
    if (name !== 'up' && !process.argv.includes('--force')) await assertNothingToLose(db);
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

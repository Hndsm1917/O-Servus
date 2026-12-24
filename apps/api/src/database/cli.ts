import { loadConfig } from '../config/app-config.js';
import { COMMAND_NAMES, runCommand } from './commands.js';
import { createDb } from './create-db.js';

async function main(): Promise<void> {
  const name = COMMAND_NAMES.find((command) => command === process.argv[2]);
  if (!name) {
    console.error(`Usage: cli.js <${COMMAND_NAMES.join('|')}> [--force]`);
    process.exitCode = 2;
    return;
  }
  const config = loadConfig();
  const db = createDb(config.databaseUrl, config.dbConnectionTimeoutMs);
  try {
    const applied = await runCommand(db, name, process.argv.includes('--force'));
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

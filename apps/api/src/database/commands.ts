import { EDITED_KEY, isEdited } from './content-lock.js';
import type { Database } from './create-db.js';
import { migrateDownOne, migrateToLatest, migrateToZero } from './migrate.js';

const COMMANDS = {
  up: migrateToLatest,
  down: migrateDownOne,
  reset: async (db: Database) => [...(await migrateToZero(db)), ...(await migrateToLatest(db))],
} as const;
export type Command = keyof typeof COMMANDS;
export const COMMAND_NAMES = Object.keys(COMMANDS) as Command[];

async function hasTable(db: Database, table: string): Promise<boolean> {
  return (await db.introspection.getTables()).some(({ name }) => name === table);
}

/**
 * `down` and `reset` drop tables, and work done in the admin exists nowhere
 * else until it is exported. The mark decides and not the tables of the admin:
 * after one forced step down those are gone, the edited words are not.
 */
export async function runCommand(db: Database, name: Command, force: boolean): Promise<string[]> {
  if (name !== 'up' && !force && (await hasTable(db, 'content_meta')) && (await isEdited(db))) {
    throw new Error(
      'This database holds work done in the admin. Nothing was changed. ' +
        'pnpm content:export saves the current release only: publish first, and finish the drafts before that. ' +
        '--force deletes everything that is not in the files.',
    );
  }
  const applied = await COMMANDS[name](db);
  // Without the words nothing is left to protect, and the seed has to work again.
  if (name === 'down' && (await hasTable(db, 'content_meta')) && !(await hasTable(db, 'lexemes'))) {
    await db.deleteFrom('content_meta').where('key', '=', EDITED_KEY).execute();
  }
  return applied;
}

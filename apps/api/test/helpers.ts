import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { loadConfig } from '../src/config/app-config.js';
import { createDb, type Database } from '../src/database/create-db.js';
import { migrateToLatest, migrateToZero } from '../src/database/migrate.js';
import { SeedRepository } from '../src/seed/seed.repository.js';
import { readSeedSource, type SeedSource } from '../src/seed/seed-source.js';

/** A small course of its own: the real one changes with every edit of the content. */
export const DATA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/data');

export async function readData<T>(...segments: string[]): Promise<T> {
  return JSON.parse(await readFile(path.join(DATA_DIR, ...segments), 'utf8')) as T;
}

/** The e2e suite drops every table; refuse to do that to anything but a test database. */
export function assertDisposableDatabase(): string {
  const { databaseUrl } = loadConfig();
  const name = new URL(databaseUrl).pathname.replace(/^\//, '');
  if (!/test/i.test(name) && process.env['CI'] !== 'true' && process.env['E2E_ALLOW_ANY_DB'] !== '1') {
    throw new Error(
      `Refusing to run e2e against database "${name}": the suite rolls all migrations back. ` +
        'Use a database whose name contains "test" (createdb o_servus_test) or set E2E_ALLOW_ANY_DB=1.',
    );
  }
  return databaseUrl;
}

export interface TestContext {
  db: Database;
  source: SeedSource;
}

/** Fresh schema + seed, the state every content test starts from. */
export async function prepareDatabase(): Promise<TestContext> {
  const db = createDb(assertDisposableDatabase());
  await migrateToZero(db);
  await migrateToLatest(db);
  const source = await readSeedSource(DATA_DIR);
  await new SeedRepository(db).seed(source);
  return { db, source };
}

/**
 * `env` overrides are applied only while the app is built (config is read
 * then); `undefined` removes a variable. CORS_ORIGINS and ADMIN_ENABLED are
 * cleared by default so results do not depend on the shell or CI environment.
 */
export async function createApp(
  env: Record<string, string | undefined> = {},
): Promise<INestApplication> {
  const saved = { ...process.env };
  for (const [key, value] of Object.entries({ CORS_ORIGINS: undefined, ADMIN_ENABLED: undefined, ...env })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule.forRoot(loadConfig())] }).compile();
    const app = moduleRef.createNestApplication();
    configureApp(app, loadConfig());
    await app.init();
    return app;
  } finally {
    process.env = saved;
  }
}

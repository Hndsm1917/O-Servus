import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, it } from 'vitest';
import { createDb, type Database } from '../src/database/create-db.js';
import { migrateToLatest, migrateToZero } from '../src/database/migrate.js';
import { assertDisposableDatabase, createApp } from './helpers.js';

describe('migrated but unseeded database', () => {
  let app: INestApplication;
  let db: Database;

  beforeAll(async () => {
    db = createDb(assertDisposableDatabase());
    await migrateToZero(db);
    await migrateToLatest(db);
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
    await db.destroy();
  });

  const get = (url: string) => request(app.getHttpServer()).get(url);

  it.each(['/api/units', '/api/lexicon', '/api/lexicon?locale=en', '/api/units/day-1/exercises'])(
    '%s is 503 "content not loaded", never an empty 200',
    async (url) => {
      await get(url).expect(503);
    },
  );

  it.each(['/api/lexicon?locale=EN', '/api/lexicon?locale=english', '/api/units/..%2Fx/exercises', '/api/units/a%20b/exercises'])(
    'malformed input %s is 400 even before content exists (validation wins)',
    async (url) => {
      await get(url).expect(400);
    },
  );

  it('health is still ok (the database itself is up)', async () => {
    await get('/api/health').expect(200);
  });
});

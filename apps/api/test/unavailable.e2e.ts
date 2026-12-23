import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './helpers.js';

describe('database unreachable', () => {
  let app: INestApplication;
  const saved = { ...process.env };

  beforeAll(async () => {
    // Nothing listens on port 1: connections are refused immediately; the
    // timeout bounds the worse case where packets are silently dropped.
    process.env['DATABASE_URL'] = 'postgres://nobody@127.0.0.1:1/none';
    process.env['DB_CONNECTION_TIMEOUT_MS'] = '300';
    app = await createApp();
  });

  afterAll(async () => {
    await app.close();
    process.env = saved;
  });

  it('health answers 503 with db down, quickly', async () => {
    const started = Date.now();
    const res = await request(app.getHttpServer()).get('/api/health').expect(503);
    expect(res.body).toEqual({ status: 'error', db: 'down' });
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it.each(['/api/units', '/api/lexicon', '/api/units/day-1/exercises'])(
    '%s answers 503, not a hang or a 500',
    async (url) => {
      await request(app.getHttpServer()).get(url).expect(503);
    },
  );
});

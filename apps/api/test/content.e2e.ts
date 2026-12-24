import type { INestApplication } from '@nestjs/common';
import type { Exercise, LexiconResponse, Unit } from '@o-servus/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SeedRepository } from '../src/seed/seed.repository.js';
import { createApp, prepareDatabase, readData, type TestContext } from './helpers.js';

describe('content API', () => {
  let app: INestApplication;
  let ctx: TestContext;
  let units: Unit[];
  let lexiconFile: LexiconResponse;

  beforeAll(async () => {
    ctx = await prepareDatabase();
    app = await createApp();
    units = await readData<Unit[]>('units.json');
    lexiconFile = await readData<LexiconResponse>('lexicon.json');
  });

  afterAll(async () => {
    await app.close();
    await ctx.db.destroy();
  });

  const get = (url: string) => request(app.getHttpServer()).get(url);

  describe('GET /api/health', () => {
    it('is ok with the database up', async () => {
      const res = await get('/api/health').expect(200);
      expect(res.body).toEqual({ status: 'ok', db: 'up' });
    });
  });

  describe('GET /api/units', () => {
    it('equals units.json, in file order', async () => {
      const res = await get('/api/units').expect(200);
      expect(res.body).toEqual(units);
      expect((res.body as Unit[]).map((u) => u.id)).toEqual(units.map((u) => u.id));
    });
  });

  describe('GET /api/units/:unitId/exercises', () => {
    it.each(['day-1', 'day-2', 'day-3'])(
      'equals exercises/%s.json, original order',
      async (unitId) => {
        const expected = await readData<Exercise[]>('exercises', `${unitId}.json`);
        const res = await get(`/api/units/${unitId}/exercises`).expect(200);
        expect(res.body).toEqual(expected);
      },
    );

    it('is 404 for an unknown unit', async () => {
      await get('/api/units/day-99/exercises').expect(404);
    });

    it('is 404 for a unit without exercises', async () => {
      await ctx.db.deleteFrom('exercises').where('unit_id', '=', 'day-3').execute();
      try {
        await get('/api/units/day-3/exercises').expect(404);
      } finally {
        await new SeedRepository(ctx.db).seed(ctx.source);
      }
      await get('/api/units/day-3/exercises').expect(200);
    });

    it.each(['a b', '-x', 'x'.repeat(65)])('is 400 for malformed id %j', async (id) => {
      await get(`/api/units/${encodeURIComponent(id)}/exercises`).expect(400);
    });
  });

  describe('GET /api/lexicon', () => {
    it('equals lexicon.json for the content locale', async () => {
      const res = await get('/api/lexicon?locale=en').expect(200);
      expect(res.body).toEqual(lexiconFile);
      expect((res.body as LexiconResponse).lexemes).toHaveLength(lexiconFile.lexemes.length);
    });

    it('serves the content locale when the parameter is missing', async () => {
      const res = await get('/api/lexicon').expect(200);
      expect(res.body).toEqual(lexiconFile);
    });

    it.each(['de', 'uk', 'fr-CA'])(
      'falls back to the content locale for locale=%s (200, body.locale=en)',
      async (locale) => {
        const res = await get(`/api/lexicon?locale=${locale}`).expect(200);
        expect(res.body).toEqual(lexiconFile);
        expect((res.body as LexiconResponse).locale).toBe('en');
      },
    );

    it('uses translations of a locale that exists and falls back per lexeme', async () => {
      const first = lexiconFile.lexemes[0];
      expect(first).toBeDefined();
      await ctx.db
        .insertInto('lexeme_translations')
        .values({ lexeme_id: first!.id, locale: 'uk', value: 'будь ласка' })
        .execute();
      try {
        const body = (await get('/api/lexicon?locale=uk').expect(200)).body as LexiconResponse;
        expect(body.locale).toBe('uk');
        expect(body.lexemes[0]?.translation).toBe('будь ласка');
        expect(body.lexemes[1]?.translation).toBe(lexiconFile.lexemes[1]?.translation);
      } finally {
        await ctx.db.deleteFrom('lexeme_translations').where('locale', '=', 'uk').execute();
      }
    });

    it.each(['english', 'EN', 'e', 'en_US', ''])('is 400 for malformed locale %j', async (locale) => {
      await get(`/api/lexicon?locale=${encodeURIComponent(locale)}`).expect(400);
    });
  });

  describe('docs and CORS', () => {
    it('serves the OpenAPI document', async () => {
      const res = await get('/api/docs-json').expect(200);
      expect(Object.keys((res.body as { paths: object }).paths)).toEqual(
        expect.arrayContaining(['/api/health', '/api/lexicon', '/api/units', '/api/units/{unitId}/exercises']),
      );
      await get('/api/docs').expect(200);
    });

    it('sends no CORS headers when CORS_ORIGINS is empty', async () => {
      const res = await get('/api/health').set('Origin', 'http://localhost:4200');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('allows exactly the configured CORS origins', async () => {
      const cors = await createApp({ CORS_ORIGINS: 'http://localhost:4200, https://example.org/' });
      try {
        const server = cors.getHttpServer();
        const allowed = await request(server).get('/api/health').set('Origin', 'http://localhost:4200');
        expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:4200');
        const trailing = await request(server).get('/api/health').set('Origin', 'https://example.org');
        expect(trailing.headers['access-control-allow-origin']).toBe('https://example.org');
        const other = await request(server).get('/api/health').set('Origin', 'http://evil.test');
        expect(other.headers['access-control-allow-origin']).toBeUndefined();
      } finally {
        await cors.close();
      }
    });

    it('sets security headers and hides X-Powered-By', async () => {
      const res = await get('/api/health');
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });
  });
});

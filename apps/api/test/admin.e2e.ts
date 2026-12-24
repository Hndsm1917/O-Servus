import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { AdminLexeme, ContentRelease, LexemeDraft, LexiconResponse, ReleasePreview } from '@o-servus/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { exportRelease } from '../src/admin/export.js';
import { SeedRepository } from '../src/seed/seed.repository.js';
import { readSeedSource } from '../src/seed/seed-source.js';
import { createApp, prepareDatabase, type TestContext } from './helpers.js';

const PAGE = 'http://localhost:4300';

const EMPTY: LexemeDraft = {
  kind: 'word',
  level: null,
  headword: '',
  partOfSpeech: null,
  translation: '',
  isAustrian: false,
  standardVariant: null,
  imageUrl: null,
  audioUrl: null,
  examples: [],
};
const ROLL: LexemeDraft = {
  ...EMPTY,
  level: 'A1',
  headword: 'Semmel',
  partOfSpeech: 'noun',
  translation: 'bread roll',
  isAustrian: true,
  standardVariant: 'Brötchen',
  noun: { article: 'die', plural: 'die Semmeln', genitive: 'der Semmel', noPlural: false },
  examples: [{ id: 'ex-roll', text: 'Zwei Semmeln, bitte.', translation: 'Two rolls, please.', audioUrl: null }],
};

describe('admin', () => {
  let ctx: TestContext;
  let app: INestApplication;

  // Every test starts from the seeded course, before anybody has edited it.
  beforeEach(async () => {
    ctx = await prepareDatabase();
    app = await createApp({ ADMIN_ENABLED: 'true', ADMIN_ORIGIN: PAGE });
    return async () => {
      await app.close();
      await ctx.db.destroy();
    };
  });

  // CI seeds the same database afterwards, and the seed refuses to run over edited content.
  afterAll(async () => {
    const { db } = await prepareDatabase();
    await db.destroy();
  });

  const http = () => request(app.getHttpServer());
  const word = async (id: string) => (await http().get(`/api/admin/lexemes/${id}`).expect(200)).body as AdminLexeme;
  const words = async () => (await http().get('/api/admin/lexemes').expect(200)).body as AdminLexeme[];
  const create = async (content: LexemeDraft) =>
    (await http().post('/api/admin/lexemes').send({ content }).expect(201)).body as AdminLexeme;
  const save = (id: string, version: number | null, content: LexemeDraft) =>
    http().put(`/api/admin/lexemes/${id}/draft`).send({ version, content });
  const ready = (id: string, version: number) => http().post(`/api/admin/lexemes/${id}/ready`).send({ version });
  const preview = async () => (await http().get('/api/admin/releases/preview').expect(200)).body as ReleasePreview;
  const publish = (note = '') => http().post('/api/admin/releases').send({ note });
  const site = async () => (await http().get('/api/lexicon').expect(200)).body as LexiconResponse;

  describe('a word on its way to the site', () => {
    it('goes from an empty draft through ready and a release to the learner', async () => {
      const seeded = await site();

      const draft = await create(EMPTY);
      expect(draft).toMatchObject({ draftVersion: 1, ready: false, dayIds: [] });
      expect(draft.issues.filter(({ severity }) => severity === 'error').map(({ code }) => code)).toEqual([
        'headword-missing',
        'part-of-speech-missing',
        'level-missing',
        'translation-missing',
      ]);
      const refused = await ready(draft.id, 1).expect(422);
      expect(refused.body.issues).toEqual(draft.issues);

      const saved = (await save(draft.id, 1, ROLL).expect(200)).body as AdminLexeme;
      expect(saved).toMatchObject({ draftVersion: 2, content: ROLL });
      expect(await site()).toEqual(seeded);

      const done = (await ready(draft.id, 2).expect(200)).body as AdminLexeme;
      expect(done).toMatchObject({ draftVersion: null, ready: true, content: ROLL });
      expect(done.issues).toEqual([{ code: 'day-missing', severity: 'warning' }]);

      expect((await publish('First words').expect(201)).body).toMatchObject({
        note: 'First words',
        current: true,
        lexemes: seeded.lexemes.length + 1,
        units: ctx.source.units.length,
      });
      const { lexemes } = await site();
      expect(lexemes.slice(0, -1)).toEqual(seeded.lexemes);
      expect(lexemes.at(-1)).toEqual({
        id: draft.id,
        kind: 'word',
        level: 'A1',
        headword: 'Semmel',
        partOfSpeech: 'noun',
        translation: 'bread roll',
        isAustrian: true,
        standardVariant: 'Brötchen',
        imageUrl: null,
        audioUrl: null,
        dayIds: [],
        noun: { article: 'die', plural: 'die Semmeln', genitive: 'der Semmel' },
        examples: ROLL.examples,
      });
    });

    it('stays off the site while it is ready but not released', async () => {
      await publish().expect(201);
      const before = await site();
      const tram = await word('tram');
      await save('tram', null, { ...tram.content, translation: 'streetcar' }).expect(200);
      await ready('tram', 1).expect(200);

      expect(await site()).toEqual(before);
      const change = (await preview()).lexemes.changed;
      expect(change.map(({ fields, after }) => [fields, after.translation])).toEqual([[['translation'], 'streetcar']]);

      await publish().expect(201);
      expect((await site()).lexemes.find(({ id }) => id === 'tram')?.translation).toBe('streetcar');
      const releases = (await http().get('/api/admin/releases').expect(200)).body as ContentRelease[];
      expect(releases.map(({ current }) => current)).toEqual([true, false]);
    });

    it('loses the forms and examples that were taken out, and only its own', async () => {
      const others = (await words()).filter(({ id }) => id !== 'tram');
      const tram = await word('tram');
      await save('tram', null, {
        ...tram.content,
        partOfSpeech: 'expression',
        examples: tram.content.examples.slice(1),
      }).expect(200);
      const { content } = (await ready('tram', 1).expect(200)).body as AdminLexeme;

      expect(content.noun).toBeUndefined();
      expect(content.examples).toEqual(tram.content.examples.slice(1));
      expect((await words()).filter(({ id }) => id !== 'tram')).toEqual(others);
      expect((await word('tram')).dayIds).toEqual([1, 4]);
    });

    it('goes back to the ready state when the draft is dropped, a new word disappears', async () => {
      const tram = await word('tram');
      await save('tram', null, { ...tram.content, translation: 'x' }).expect(200);
      await http().delete('/api/admin/lexemes/tram/draft?version=1').expect(204);
      expect(await word('tram')).toEqual(tram);

      const fresh = await create(ROLL);
      await http().delete(`/api/admin/lexemes/${fresh.id}/draft?version=1`).expect(204);
      await http().get(`/api/admin/lexemes/${fresh.id}`).expect(404);
    });
  });

  describe('what it refuses', () => {
    it('a save over a newer draft from another tab', async () => {
      const { id } = await create(ROLL);
      await save(id, 1, { ...ROLL, translation: 'first tab' }).expect(200);
      await save(id, 1, { ...ROLL, translation: 'second tab' }).expect(409);
      await save(id, null, ROLL).expect(409);
      await ready(id, 1).expect(409);
      await http().delete(`/api/admin/lexemes/${id}/draft?version=1`).expect(409);
      expect((await word(id)).content.translation).toBe('first tab');
      // Without a draft there is no version to continue.
      await save('tram', 3, ROLL).expect(409);
    });

    it('two saves at the same moment: one wins, the other hears about it', async () => {
      const { id } = await create(ROLL);
      const statuses = await Promise.all(
        ['a', 'b', 'c'].map(async (translation) => (await save(id, 1, { ...ROLL, translation })).status),
      );
      expect(statuses.sort()).toEqual([200, 409, 409]);
    });

    it('a second word with the same spelling and part of speech', async () => {
      const twin = await create({ ...ROLL, headword: ' Sackerl ' });
      expect(twin.issues).toContainEqual({ code: 'duplicate', severity: 'error', lexemeId: 'bag' });
      await ready(twin.id, 1).expect(422);

      const [first, second] = [await create(ROLL), await create(ROLL)];
      expect(second.issues).toContainEqual({ code: 'duplicate', severity: 'warning', lexemeId: first.id });
      await ready(second.id, 1).expect(200);
      expect((await word(first.id)).issues).toContainEqual({
        code: 'duplicate',
        severity: 'error',
        lexemeId: second.id,
      });
    });

    it('an example that belongs to another word', async () => {
      const [stolen] = (await word('tram')).content.examples;
      const thief = await create({ ...ROLL, examples: [stolen!] });
      await ready(thief.id, 1).expect(409);
      expect((await word('tram')).content.examples).toContainEqual(stolen);
      expect((await word(thief.id)).draftVersion).toBe(1);
    });

    it('a release without changes', async () => {
      await publish().expect(201);
      expect(await preview()).toEqual({
        lexemes: { added: [], changed: [], removed: [] },
        units: { added: [], changed: [], removed: [] },
        blocked: [],
        drafts: 0,
      });
      await publish().expect(409);
    });

    it('a release with a word that breaks the rules', async () => {
      await ctx.db.updateTable('lexeme_translations').set({ value: '' }).where('lexeme_id', '=', 'milk').execute();
      expect((await preview()).blocked).toEqual([
        { id: 'milk', headword: 'Milch', issues: [{ code: 'translation-missing', severity: 'error' }] },
      ]);
      expect((await publish().expect(422)).body.blocked).toHaveLength(1);
      expect((await http().get('/api/admin/releases').expect(200)).body).toEqual([]);
    });

    it.each<[string, unknown]>([
      ['no body', undefined],
      ['an unknown field', { content: { ...ROLL, topic: 'shop' } }],
      ['an unknown level', { content: { ...ROLL, level: 'A0' } }],
      ['a missing field', { content: { ...ROLL, headword: undefined } }],
      ['a script instead of a picture', { content: { ...ROLL, imageUrl: 'javascript:alert(1)' } }],
      ['the same example twice', { content: { ...ROLL, examples: [...ROLL.examples, ...ROLL.examples] } }],
      ['a text without end', { content: { ...ROLL, headword: 'a'.repeat(121) } }],
    ])('a malformed word: %s', async (_, body) => {
      await http().post('/api/admin/lexemes').send(body as object).expect(400);
      expect(await words()).toHaveLength(ctx.source.lexicon.lexemes.length);
    });

    it('unknown and malformed ids', async () => {
      await http().get('/api/admin/lexemes/nope').expect(404);
      await save('nope', null, ROLL).expect(404);
      await ready('nope', 1).expect(404);
      await http().get('/api/admin/lexemes/a%20b').expect(400);
      await http().delete('/api/admin/lexemes/tram/draft').expect(400);
    });
  });

  describe('who may call it', () => {
    it('its own page and tools without a page', async () => {
      await http().get('/api/admin/lexemes').expect(200);
      await http().post('/api/admin/lexemes').set('Origin', PAGE).send({ content: ROLL }).expect(201);
    });

    it('no other page and no foreign name for this computer', async () => {
      await http().post('/api/admin/lexemes').set('Origin', 'https://example.org').send({ content: ROLL }).expect(403);
      await http().post('/api/admin/lexemes').set('Origin', 'null').send({ content: ROLL }).expect(403);
      await http().get('/api/admin/lexemes').set('Host', 'example.org:3000').expect(403);
      expect(await words()).toHaveLength(ctx.source.lexicon.lexemes.length);
      // The public part does not care.
      await http().get('/api/lexicon').set('Host', 'example.org:3000').expect(200);
    });

    it('nobody when the admin is off, which is the default', async () => {
      const plain = await createApp({ ADMIN_ENABLED: undefined });
      try {
        await request(plain.getHttpServer()).get('/api/admin/lexemes').expect(404);
        await request(plain.getHttpServer()).post('/api/admin/releases').send({ note: '' }).expect(404);
      } finally {
        await plain.close();
      }
    });
  });

  describe('the seed', () => {
    const seed = () => new SeedRepository(ctx.db).seed(ctx.source);

    it.each<[string, () => Promise<unknown>]>([
      ['a draft', () => create(ROLL)],
      ['a release', () => publish().expect(201)],
      [
        'a word that is ready, with no draft or release left',
        async () => {
          const { id } = await create(ROLL);
          await ready(id, 1).expect(200);
        },
      ],
    ])('refuses to delete %s', async (_, work) => {
      await seed();
      await work();
      const before = await words();
      await expect(seed()).rejects.toThrow(/work done in the admin/);
      expect(await words()).toEqual(before);
    });

    it('is not blocked by a change that was refused', async () => {
      await http().post('/api/admin/lexemes').send({}).expect(400);
      await ready('tram', 1).expect(409);
      await seed();
    });
  });

  describe('the export', () => {
    let dir: string;
    beforeAll(async () => {
      dir = await mkdtemp(path.join(tmpdir(), 'o-servus-export-'));
    });
    afterAll(() => rm(dir, { recursive: true }));

    it('writes files that seed the same course again', async () => {
      await expect(exportRelease(ctx.db, dir)).rejects.toThrow(/Nothing has been published/);

      const { id } = await create(ROLL);
      await ready(id, 1).expect(200);
      await publish().expect(201);
      // A later draft is not part of the release.
      await create({ ...ROLL, headword: 'Jause' });
      expect(await exportRelease(ctx.db, dir)).toEqual({
        lexemes: ctx.source.lexicon.lexemes.length + 1,
        units: ctx.source.units.length,
      });

      const text = await readFile(path.join(dir, 'lexicon.json'), 'utf8');
      expect(text).toMatch(/^\{\n {2}"locale": "en",\n {2}"userLevel": "A2",\n {2}"lexemes": \[\n {4}\{\n {6}"id":/);
      const copy = await readSeedSource(dir);
      expect(copy.lexicon).toEqual(await site());
      expect(copy.units).toEqual(ctx.source.units);
    });
  });
});

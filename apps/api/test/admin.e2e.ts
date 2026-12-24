import { mkdir, mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { AdminLexeme, ContentRelease, LexemeDraft, LexiconResponse, ReleasePreview, Unit } from '@o-servus/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { exportRelease } from '../src/admin/export.js';
import { listen } from '../src/app.setup.js';
import { runCommand } from '../src/database/commands.js';
import { lockContent } from '../src/database/content-lock.js';
import { loadConfig } from '../src/config/app-config.js';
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
/** Every field has its own value, so one that lands in the wrong place shows. */
const PICK_UP: LexemeDraft = {
  ...EMPTY,
  level: 'B1',
  headword: 'abholen',
  partOfSpeech: 'verb',
  translation: 'to pick up',
  imageUrl: 'https://example.org/abholen.jpg',
  audioUrl: 'https://example.org/abholen.mp3',
  verb: {
    auxiliary: 'haben',
    separable: true,
    irregular: true,
    present: { ich: 'hole ab', du: 'holst ab', er: 'holt ab', wir: 'holen ab', ihr: 'holt ab (ihr)', sie: 'holen ab (sie)' },
    praeteritum: 'holte ab',
    partizip2: 'abgeholt',
  },
  examples: [
    { id: 'ex-pick-up-2', text: 'Holst du mich ab?', translation: 'Will you pick me up?', audioUrl: 'https://example.org/2.mp3' },
    { id: 'ex-pick-up-1', text: 'Ich hole dich ab.', translation: 'I will pick you up.', audioUrl: null },
  ],
};
const SHARP: LexemeDraft = {
  ...EMPTY,
  level: 'A2',
  headword: 'scharf',
  partOfSpeech: 'adjective',
  translation: 'spicy',
  adjective: { comparative: 'schärfer', superlative: 'am schärfsten' },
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
  const save = (id: string, version: number, content: LexemeDraft) =>
    http().put(`/api/admin/lexemes/${id}/draft`).send({ version, content });
  const ready = (id: string, version: number) => http().post(`/api/admin/lexemes/${id}/ready`).send({ version });
  const preview = async () => (await http().get('/api/admin/releases/preview').expect(200)).body as ReleasePreview;
  const publish = (note = '') => http().post('/api/admin/releases').send({ note });
  const site = async () => (await http().get('/api/lexicon').expect(200)).body as LexiconResponse;
  const releases = async () => (await http().get('/api/admin/releases').expect(200)).body as ContentRelease[];

  /** Holds the lock of the content and checks that the work waits for it. */
  async function expectToWaitForLock(work: () => Promise<unknown>): Promise<void> {
    let done = false;
    // In an object: a bare promise would be awaited before the lock is released.
    const { waiting } = await ctx.db.transaction().execute(async (trx) => {
      await lockContent(trx);
      const running = (async () => {
        await work();
        done = true;
      })();
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(done).toBe(false);
      return { waiting: running };
    });
    await waiting;
  }

  describe('a word on its way to the site', () => {
    it('goes from an empty draft through ready and a release to the learner', async () => {
      const seeded = await site();

      const draft = await create(EMPTY);
      expect(draft).toMatchObject({ version: 1, hasDraft: true, ready: false, dayIds: [] });
      expect(draft.issues.filter(({ severity }) => severity === 'error').map(({ code }) => code)).toEqual([
        'headword-missing',
        'part-of-speech-missing',
        'level-missing',
        'translation-missing',
      ]);
      const refused = await ready(draft.id, 1).expect(422);
      expect(refused.body.issues).toEqual(draft.issues);

      const saved = (await save(draft.id, 1, ROLL).expect(200)).body as AdminLexeme;
      expect(saved).toMatchObject({ version: 2, hasDraft: true, content: ROLL });
      expect(await site()).toEqual(seeded);

      const done = (await ready(draft.id, 2).expect(200)).body as AdminLexeme;
      expect(done).toMatchObject({ version: 3, hasDraft: false, ready: true, content: ROLL });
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
      const before = await site();
      const tram = await word('tram');
      expect(tram).toMatchObject({ version: 0, hasDraft: false, ready: true });
      await save('tram', 0, { ...tram.content, translation: 'streetcar' }).expect(200);
      await ready('tram', 1).expect(200);

      // The very first edit already: it keeps the seeded course as a release.
      expect(await site()).toEqual(before);
      expect(await releases()).toMatchObject([
        { note: 'Before the first edit', current: true, lexemes: before.lexemes.length },
      ]);
      const change = (await preview()).lexemes.changed;
      expect(change.map(({ fields, after }) => [fields, after.translation])).toEqual([[['translation'], 'streetcar']]);

      await publish().expect(201);
      // In its old place, with nothing else changed.
      expect((await site()).lexemes).toEqual(
        before.lexemes.map((lexeme) => (lexeme.id === 'tram' ? { ...lexeme, translation: 'streetcar' } : lexeme)),
      );
      expect((await releases()).map(({ current }) => current)).toEqual([true, false]);
    });

    it('arrives with every form, picture and recording', async () => {
      for (const draft of [PICK_UP, SHARP]) {
        const { id } = await create(draft);
        await ready(id, 1).expect(200);
        expect((await word(id)).content).toEqual(draft);
        await publish().expect(201);
        const { verb, adjective, imageUrl, audioUrl, examples } = draft;
        const learned = (await site()).lexemes.find((lexeme) => lexeme.id === id);
        expect(learned).toMatchObject({ imageUrl, audioUrl, examples });
        expect(learned?.verb).toEqual(verb);
        expect(learned?.adjective).toEqual(adjective);
      }
    });

    it('keeps its translations into other languages', async () => {
      const [example] = (await word('tram')).content.examples;
      await ctx.db.insertInto('lexeme_translations').values({ lexeme_id: 'tram', locale: 'tr', value: 'tramvay' }).execute();
      await ctx.db
        .insertInto('lexeme_example_translations')
        .values({ example_id: example!.id, locale: 'tr', value: 'Tramvay geliyor.' })
        .execute();
      await save('tram', 0, { ...(await word('tram')).content, translation: 'streetcar' }).expect(200);
      await ready('tram', 1).expect(200);

      const words = await ctx.db.selectFrom('lexeme_translations').selectAll().where('lexeme_id', '=', 'tram').execute();
      expect(words.map(({ locale, value }) => [locale, value]).sort()).toEqual([['en', 'streetcar'], ['tr', 'tramvay']]);
      const sentences = await ctx.db.selectFrom('lexeme_example_translations').select('value').where('locale', '=', 'tr').execute();
      expect(sentences).toEqual([{ value: 'Tramvay geliyor.' }]);
    });

    it('leaves the days to the release too', async () => {
      await create(ROLL);
      const before = (await http().get('/api/units').expect(200)).body as Unit[];
      await ctx.db.updateTable('units').set({ title: 'Renamed' }).where('id', '=', 'day-1').execute();
      expect((await http().get('/api/units').expect(200)).body).toEqual(before);
      const { units, drafts } = await preview();
      expect(units.changed.map(({ fields }) => fields)).toEqual([['title']]);
      expect(drafts).toBe(1);
    });

    it('loses the forms and examples that were taken out, and only its own', async () => {
      const others = (await words()).filter(({ id }) => id !== 'tram');
      const tram = await word('tram');
      await save('tram', 0, {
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
      await save('tram', 0, { ...tram.content, translation: 'x' }).expect(200);
      await http().delete('/api/admin/lexemes/tram/draft?version=1').expect(204);
      expect(await word('tram')).toEqual({ ...tram, version: 2 });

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
      await save(id, 0, ROLL).expect(409);
      await ready(id, 1).expect(409);
      await http().delete(`/api/admin/lexemes/${id}/draft?version=1`).expect(409);
      expect((await word(id)).content.translation).toBe('first tab');
    });

    it('a save made from a word that has become ready since', async () => {
      const { content } = await word('tram');
      await save('tram', 0, { ...content, translation: 'streetcar' }).expect(200);
      await ready('tram', 1).expect(200);
      // The other tab still has the word as it was before all this.
      await save('tram', 0, { ...content, isAustrian: true }).expect(409);
      expect((await word('tram')).content.translation).toBe('streetcar');
    });

    it('a save made from an earlier draft than the one that is open now', async () => {
      const { content } = await word('tram');
      await save('tram', 0, { ...content, translation: 'first draft' }).expect(200);
      await http().delete('/api/admin/lexemes/tram/draft?version=1').expect(204);
      await save('tram', 2, { ...content, translation: 'second draft' }).expect(200);
      await save('tram', 1, { ...content, translation: 'old tab' }).expect(409);
      await ready('tram', 1).expect(409);
      expect((await word('tram')).content.translation).toBe('second draft');
    });

    it('to finish or drop a draft that does not exist', async () => {
      await ready('tram', 0).expect(409);
      await http().delete('/api/admin/lexemes/tram/draft?version=0').expect(409);
      expect(await releases()).toEqual([]);
    });

    it('two saves at the same moment: one wins, the other hears about it', async () => {
      const { id } = await create(ROLL);
      const statuses = await Promise.all(
        ['a', 'b', 'c'].map(async (translation) => (await save(id, 1, { ...ROLL, translation })).status),
      );
      expect(statuses.sort()).toEqual([200, 409, 409]);
    });

    // The test above passes by luck without the lock, this one does not.
    it('to change anything while another change is running', async () => {
      const { id } = await create(ROLL);
      await expectToWaitForLock(() => save(id, 1, { ...ROLL, translation: 'later' }).expect(200));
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

    it('a second word that only looks the same', async () => {
      const twins = ['Sackerl\u200b', '\u00a0Sackerl', 'Sack\u00aderl'];
      for (const headword of twins) {
        expect((await create({ ...ROLL, headword })).issues).toContainEqual({
          code: 'duplicate',
          severity: 'error',
          lexemeId: 'bag',
        });
      }
      const apart = await create({ ...ROLL, headword: 'Gru\u0308n\u00a0 Haus' });
      expect(apart.content.headword).toBe('Grün Haus');
    });

    it('an example that belongs to another word', async () => {
      const [stolen] = (await word('tram')).content.examples;
      const thief = await create({ ...ROLL, examples: [stolen!] });
      await ready(thief.id, 1).expect(400);
      expect((await word('tram')).content.examples).toContainEqual(stolen);
      expect(await word(thief.id)).toMatchObject({ version: 1, hasDraft: true });
    });

    it('a release without changes', async () => {
      await publish().expect(409);
      expect(await releases()).toEqual([]);
      const { id } = await create(ROLL);
      await ready(id, 1).expect(200);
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
      expect(await releases()).toEqual([]);
    });

    it.each<[string, unknown]>([
      ['no body', undefined],
      ['an unknown field', { content: { ...ROLL, topic: 'shop' } }],
      ['an unknown level', { content: { ...ROLL, level: 'A0' } }],
      ['a missing field', { content: { ...ROLL, headword: undefined } }],
      ['a script instead of a picture', { content: { ...ROLL, imageUrl: 'javascript:alert(1)' } }],
      ['a picture without encryption', { content: { ...ROLL, imageUrl: 'http://example.org/a.jpg' } }],
      ['a character the database cannot store', { content: { ...ROLL, headword: 'Sem\u0000mel' } }],
      ['the same in an address', { content: { ...ROLL, imageUrl: 'https://example.org/a\u0000.png' } }],
      ['half a character', { content: { ...ROLL, translation: 'roll \ud83e' } }],
      ['two lines in one', { content: { ...ROLL, headword: 'Sem\nmel' } }],
      ['the same example twice', { content: { ...ROLL, examples: [...ROLL.examples, ...ROLL.examples] } }],
      ['a text without end', { content: { ...ROLL, headword: 'a'.repeat(121) } }],
    ])('a malformed word: %s', async (_, body) => {
      await http().post('/api/admin/lexemes').send(body as object).expect(400);
      expect(await words()).toHaveLength(ctx.source.lexicon.lexemes.length);
    });

    it('unknown and malformed ids', async () => {
      await http().get('/api/admin/lexemes/nope').expect(404);
      await save('nope', 0, ROLL).expect(404);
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

  describe('where it answers', () => {
    it.each([
      ['this computer only while the admin is on', { origin: PAGE }, ['127.0.0.1']],
      // The second one on a machine without IPv6.
      ['everywhere without the admin', null, ['::', '0.0.0.0']],
    ])('%s', async (_, admin, expected) => {
      const other = await createApp({ ADMIN_ENABLED: admin ? 'true' : undefined });
      try {
        // Port 0: any free one.
        await listen(other, { ...loadConfig(), admin, port: 0 });
        expect(expected).toContain(other.getHttpServer().address().address);
      } finally {
        await other.close();
      }
    });
  });

  it('works after its tables were dropped by force and made again', async () => {
    await ready((await create(ROLL)).id, 1).expect(200);
    await runCommand(ctx.db, 'down', true);
    await runCommand(ctx.db, 'up', false);

    const jam = await create({ ...ROLL, headword: 'Marmelade', examples: [] });
    await ready(jam.id, 1).expect(200);
    // Still not on the site before a release, and the release goes through.
    expect((await site()).lexemes.map(({ id }) => id)).not.toContain(jam.id);
    await publish().expect(201);
    expect((await site()).lexemes.map(({ id }) => id)).toContain(jam.id);
  });

  describe('the seed', () => {
    const seed = () => new SeedRepository(ctx.db).seed(ctx.source);

    it.each<[string, () => Promise<unknown>]>([
      ['a draft', () => create(ROLL)],
      [
        'a word that is ready, with no draft left',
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

    it('waits for a change that is running', async () => {
      await expectToWaitForLock(() => seed());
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

    it('replaces both files or none', async () => {
      await create(ROLL);
      await exportRelease(ctx.db, dir);
      const before = await readFile(path.join(dir, 'lexicon.json'), 'utf8');

      await ready((await words()).at(-1)!.id, 1).expect(200);
      await publish().expect(201);
      // A folder in the way of the second file.
      await mkdir(path.join(dir, 'units.json.tmp'));
      await expect(exportRelease(ctx.db, dir)).rejects.toThrow();
      expect(await readFile(path.join(dir, 'lexicon.json'), 'utf8')).toBe(before);

      await rm(path.join(dir, 'units.json.tmp'), { recursive: true });
      await exportRelease(ctx.db, dir);
      expect(await readFile(path.join(dir, 'lexicon.json'), 'utf8')).not.toBe(before);
      expect((await readdir(dir)).sort()).toEqual(['lexicon.json', 'units.json']);
    });
  });
});

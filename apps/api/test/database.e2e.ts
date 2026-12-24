import type { Kysely } from 'kysely';
import { sql } from 'kysely';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { runCommand } from '../src/database/commands.js';
import { EDITED_KEY } from '../src/database/content-lock.js';
import type { DB } from '../src/database/db.generated.js';
import { migrateDownOne, migrateToLatest, migrateToZero } from '../src/database/migrate.js';
import { SeedRepository } from '../src/seed/seed.repository.js';
import { createApp, prepareDatabase, type TestContext } from './helpers.js';

async function userTables(db: Kysely<DB>): Promise<string[]> {
  const { rows } = await sql<{ table_name: string }>`
    select table_name from information_schema.tables
    where table_schema = 'public' and table_name not like 'kysely_%'
    order by table_name`.execute(db);
  return rows.map((r) => r.table_name);
}

async function versions(db: Kysely<DB>): Promise<string[]> {
  const { rows } = await sql<{ id: string; v: string }>`
    select id, xmin::text as v from lexemes
    union all select id, xmin::text from units
    union all select id, xmin::text from exercises
    order by id`.execute(db);
  return rows.map((r) => `${r.id}:${r.v}`);
}

describe('migrations and seed', () => {
  let ctx: TestContext;
  let repo: SeedRepository;

  beforeAll(async () => {
    ctx = await prepareDatabase();
    repo = new SeedRepository(ctx.db);
  });

  afterAll(async () => {
    await ctx.db.destroy();
  });

  it('seed is idempotent: a second run changes nothing', async () => {
    const countsBefore = await repo.counts();
    const versionsBefore = await versions(ctx.db);

    const report = await repo.seed(ctx.source);

    expect(await repo.counts()).toEqual(countsBefore);
    expect(Object.values(report.written).every((n) => n === 0)).toBe(true);
    expect(Object.values(report.deleted).every((n) => n === 0)).toBe(true);
    // Not a single row version was rewritten.
    expect(await versions(ctx.db)).toEqual(versionsBefore);
  });

  it('seeds the expected amount of content', async () => {
    const counts = await repo.counts();
    expect(counts['units']).toBe(ctx.source.units.length);
    expect(counts['lexemes']).toBe(ctx.source.lexicon.lexemes.length);
    expect(counts['exercises']).toBe(
      [...ctx.source.exercises.values()].reduce((sum, list) => sum + list.length, 0),
    );
  });

  it('removes rows that disappeared from the source, and restores them', async () => {
    const before = await repo.counts();
    const dropped = ctx.source.lexicon.lexemes[0]!;
    const reduced = {
      ...ctx.source,
      lexicon: { ...ctx.source.lexicon, lexemes: ctx.source.lexicon.lexemes.slice(1) },
      units: ctx.source.units.map((u) => ({ ...u, wordIds: u.wordIds.filter((w) => w !== dropped.id) })),
      exercises: new Map([...ctx.source.exercises].filter(([unitId]) => unitId !== 'day-2')),
    };
    const report = await repo.seed(reduced);
    const after = await repo.counts();

    expect(after['lexemes']).toBe(before['lexemes']! - 1);
    expect(report.deleted['lexemes']).toBe(1);
    expect(after['exercises']).toBeLessThan(before['exercises']!);
    expect(after['unit_lexemes']).toBeLessThan(before['unit_lexemes']!);

    await repo.seed(ctx.source);
    expect(await repo.counts()).toEqual(before);
  });

  it('renumbering a unit day (same id) re-seeds fine and moves dayIds', async () => {
    const renumbered = {
      ...ctx.source,
      units: ctx.source.units.map((u) => (u.id === 'day-4' ? { ...u, day: 16 } : u)),
    };
    await repo.seed(renumbered);
    const unit = await ctx.db.selectFrom('units').select('day').where('id', '=', 'day-4').executeTakeFirst();
    expect(unit?.day).toBe(16);
    await repo.seed(ctx.source);
    const back = await ctx.db.selectFrom('units').select('day').where('id', '=', 'day-4').executeTakeFirst();
    expect(back?.day).toBe(4);
  });

  it('swapping unique values between rows works (unit days, lexeme headwords)', async () => {
    const [a, b] = ctx.source.lexicon.lexemes;
    const swappedLexemes = ctx.source.lexicon.lexemes.map((l) =>
      l.id === a!.id
        ? { ...l, headword: b!.headword, partOfSpeech: b!.partOfSpeech }
        : l.id === b!.id
          ? { ...l, headword: a!.headword, partOfSpeech: a!.partOfSpeech }
          : l,
    );
    const swapped = {
      ...ctx.source,
      lexicon: { ...ctx.source.lexicon, lexemes: swappedLexemes },
      units: ctx.source.units.map((u) =>
        u.id === 'day-1' ? { ...u, day: 2 } : u.id === 'day-2' ? { ...u, day: 1 } : u,
      ),
    };
    await repo.seed(swapped);
    const rows = await ctx.db
      .selectFrom('lexemes')
      .select(['id', 'headword'])
      .where('id', 'in', [a!.id, b!.id])
      .execute();
    expect(rows.find((r) => r.id === a!.id)?.headword).toBe(b!.headword);
    expect(rows.find((r) => r.id === b!.id)?.headword).toBe(a!.headword);
    await repo.seed(ctx.source);
    expect((await repo.counts())['lexemes']).toBe(ctx.source.lexicon.lexemes.length);
  });

  it('broken data rolls the whole seed back and leaves the old content', async () => {
    const countsBefore = await repo.counts();
    const versionsBefore = await versions(ctx.db);
    const broken = {
      ...ctx.source,
      lexicon: {
        ...ctx.source.lexicon,
        lexemes: ctx.source.lexicon.lexemes.slice(1),
      },
      units: ctx.source.units.map((u, i) =>
        i === 3 ? { ...u, wordIds: [...u.wordIds, 'no-such-lexeme'] } : u,
      ),
    };
    await expect(repo.seed(broken)).rejects.toThrow();
    expect(await repo.counts()).toEqual(countsBefore);
    expect(await versions(ctx.db)).toEqual(versionsBefore);
  });

  it('migrates down one step and up again', async () => {
    const full = await userTables(ctx.db);
    await migrateDownOne(ctx.db);
    const afterDown = await userTables(ctx.db);
    expect(afterDown).not.toContain('lexeme_drafts');
    expect(afterDown).toContain('lexemes');
    await migrateToLatest(ctx.db);
    expect(await userTables(ctx.db)).toEqual(full);
  });

  it('migrates down to zero and back, then the seed works again', async () => {
    await migrateToZero(ctx.db);
    expect(await userTables(ctx.db)).toEqual([]);
    await migrateToLatest(ctx.db);
    expect(await userTables(ctx.db)).toContain('exercises');
    await repo.seed(ctx.source);
    expect((await repo.counts())['units']).toBe(ctx.source.units.length);
  });
});

describe('migration commands over work from the admin', () => {
  let ctx: TestContext;

  beforeEach(async () => {
    ctx = await prepareDatabase();
    await ctx.db.insertInto('content_meta').values({ key: EDITED_KEY, value: '2026-12-24T00:00:00.000Z' }).execute();
    return () => ctx.db.destroy();
  });

  it('refuse to delete it, and "up" has nothing to delete', async () => {
    const before = await userTables(ctx.db);
    await expect(runCommand(ctx.db, 'down', false)).rejects.toThrow(/work done in the admin/);
    await expect(runCommand(ctx.db, 'reset', false)).rejects.toThrow(/publish first/);
    expect(await userTables(ctx.db)).toEqual(before);
    expect(await runCommand(ctx.db, 'up', false)).toEqual([]);
  });

  it('keep protecting the words after one forced step down', async () => {
    await runCommand(ctx.db, 'down', true);
    await expect(runCommand(ctx.db, 'down', false)).rejects.toThrow(/work done in the admin/);
    expect(await userTables(ctx.db)).toContain('lexemes');

    // Forced again: no words, nothing to protect, and the seed works.
    await runCommand(ctx.db, 'down', true);
    await runCommand(ctx.db, 'up', false);
    await new SeedRepository(ctx.db).seed(ctx.source);
  });

  it('start over when told to, also on an empty database', async () => {
    await runCommand(ctx.db, 'reset', true);
    await new SeedRepository(ctx.db).seed(ctx.source);
    await migrateToZero(ctx.db);
    await runCommand(ctx.db, 'reset', false);
    expect(await userTables(ctx.db)).toContain('lexemes');
  });
});

describe('a connection closed by the server', () => {
  it('does not end the API: the next request gets a new one', async () => {
    const ctx = await prepareDatabase();
    const app = await createApp();
    try {
      const server = app.getHttpServer();
      await request(server).get('/api/health').expect(200);
      // What a restart of Postgres does to idle connections.
      const { rows } = await sql<{ closed: boolean }>`
        select pg_terminate_backend(pid) as closed from pg_stat_activity
        where datname = current_database() and pid <> pg_backend_pid()`.execute(ctx.db);
      expect(rows.length).toBeGreaterThan(0);
      await new Promise((resolve) => setTimeout(resolve, 100));
      await request(server).get('/api/health').expect(200);
    } finally {
      await app.close();
      await ctx.db.destroy();
    }
  });
});

describe('a course without content', () => {
  it('is loaded and empty, not missing: the committed files while the course is rebuilt', async () => {
    const ctx = await prepareDatabase();
    try {
      const repo = new SeedRepository(ctx.db);
      await repo.seed({ units: [], exercises: new Map(), lexicon: { locale: 'en', userLevel: 'A2', lexemes: [] } });
      const app = await createApp();
      try {
        const server = app.getHttpServer();
        await request(server).get('/api/units').expect(200, []);
        await request(server).get('/api/lexicon').expect(200, { locale: 'en', userLevel: 'A2', lexemes: [] });
      } finally {
        await app.close();
      }
    } finally {
      await ctx.db.destroy();
    }
  });
});

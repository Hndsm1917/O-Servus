import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildUnits, fetchRelationIds, fetchTheory, mapBlockToTheory, mapBlocksToTheory, mapPageToUnit, readNumber, sortUnits, validateSyncedUnits
} from './sync-notion-units.mjs';

const rt = (t) => [{ plain_text: t }];

test('block mapping', () => {
  assert.deepEqual(mapBlockToTheory({ type: 'paragraph', paragraph: { rich_text: rt('Hallo') } }), { type: 'paragraph', text: 'Hallo' });
  assert.deepEqual(mapBlockToTheory({ type: 'quote', quote: { rich_text: rt('Ich bin') } }), { type: 'example', text: 'Ich bin' });
  assert.deepEqual(mapBlockToTheory({ type: 'callout', callout: { rich_text: rt('x') } }), { type: 'example', text: 'x' });
  assert.deepEqual(mapBlockToTheory({ type: 'code', code: { rich_text: rt('a'), language: 'plain text' } }), { type: 'example', text: 'a' });
  assert.equal(mapBlockToTheory({ type: 'paragraph', paragraph: { rich_text: [] } }), null);
  assert.equal(mapBlockToTheory({ type: 'image', image: {} }), null);
  assert.equal(mapBlocksToTheory([{ type: 'divider', divider: {} }]).length, 0);
});

test('page mapping and sorting', () => {
  const page = {
    id: 'p1',
    properties: {
      Titel: { type: 'title', title: rt(' Sein ') },
      Day: { type: 'number', number: 2 },
      Woche: { type: 'number', number: 1 },
      Words: { type: 'relation', relation: [{ id: 'w1' }, { id: 'w2' }] }
    }
  };
  const unit = mapPageToUnit(page, []);
  assert.deepEqual(unit, { id: 'day-2', day: 2, week: 1, title: 'Sein', grammarSummary: [], wordIds: ['w1', 'w2'] });
  assert.throws(() => mapPageToUnit({ id: 'x', properties: {} }, []));
  assert.deepEqual(sortUnits([{ day: 3 }, { day: 1 }]).map((u) => u.day), [1, 3]);
});

test('readNumber handles number, rich_text and title properties', () => {
  assert.equal(readNumber({ type: 'number', number: 4 }), 4);
  assert.equal(readNumber({ type: 'rich_text', rich_text: rt('12') }), 12);
  assert.equal(readNumber({ type: 'title', title: rt('7 ') }), 7);
  assert.equal(readNumber({ type: 'rich_text', rich_text: rt('x') }), null);
  assert.equal(readNumber(undefined), null);
});

test('week falls back to 7-day weeks', () => {
  const page = (day) => ({ id: 'p', properties: { Titel: { title: rt('t') }, Day: { type: 'number', number: day } } });
  assert.deepEqual([6, 7, 8, 14, 15].map((d) => mapPageToUnit(page(d), []).week), [1, 1, 2, 2, 3]);
});

test('relation is fetched with pagination when truncated', async () => {
  const calls = [];
  const notion = {
    pages: {
      properties: {
        retrieve: async (args) => {
          calls.push(args);
          return args.start_cursor
            ? { results: [{ relation: { id: 'c' } }], has_more: false, next_cursor: null }
            : { results: [{ relation: { id: 'a' } }, { relation: { id: 'b' } }], has_more: true, next_cursor: 'n1' };
        }
      }
    }
  };
  const truncated = { id: 'p', properties: { Words: { id: 'prop%3A', relation: [{ id: 'a' }], has_more: true } } };
  assert.deepEqual(await fetchRelationIds(notion, truncated), ['a', 'b', 'c']);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].property_id, 'prop%3A');
  assert.equal(calls[1].start_cursor, 'n1');
  const complete = { id: 'p', properties: { Words: { id: 'x', relation: [{ id: 'z' }], has_more: false } } };
  assert.deepEqual(await fetchRelationIds(notion, complete), ['z']);
  assert.equal(calls.length, 2);
  // exactly 25 inline refs and no has_more flag: still treated as truncated
  const capped = { id: 'p', properties: { Words: { id: 'wp', relation: Array.from({ length: 25 }, (_, i) => ({ id: `i${i}` })) } } };
  assert.deepEqual(await fetchRelationIds(notion, capped), ['a', 'b', 'c']);
  assert.equal(calls.length, 4);
});

test('nested children are flattened and block lists paginated', async () => {
  const para = (id, t, has_children = false) => ({ id, type: 'paragraph', has_children, paragraph: { rich_text: rt(t) } });
  const tree = {
    page: [[para('b1', 'one', true)], [para('b2', 'two')]], // two pages of results
    b1: [[{ id: 'b3', type: 'quote', has_children: false, quote: { rich_text: rt('child') } }]]
  };
  const notion = {
    blocks: {
      children: {
        list: async ({ block_id, start_cursor }) => {
          const pages = tree[block_id];
          const i = start_cursor ? Number(start_cursor) : 0;
          return { results: pages[i], has_more: i + 1 < pages.length, next_cursor: String(i + 1) };
        }
      }
    }
  };
  assert.deepEqual(await fetchTheory(notion, 'page'), [
    { type: 'paragraph', text: 'one' },
    { type: 'example', text: 'child' },
    { type: 'paragraph', text: 'two' }
  ]);
});

test('buildUnits end-to-end with mock and validation', async () => {
  const notion = {
    blocks: { children: { list: async () => ({ results: [{ id: 'b', type: 'paragraph', has_children: false, paragraph: { rich_text: rt('x') } }], has_more: false }) } },
    pages: { properties: { retrieve: async () => ({ results: [{ relation: { id: 'w9' } }], has_more: false }) } }
  };
  const page = (id, day, title = 't') => ({
    id,
    properties: { Titel: { title: rt(title) }, Day: { type: 'number', number: day }, Woche: { type: 'number', number: 1 }, Words: { id: 'wp', relation: [], has_more: true } }
  });
  const units = await buildUnits(notion, [page('p2', 2), page('p1', 1)]);
  assert.deepEqual(units.map((u) => u.id), ['day-1', 'day-2']);
  assert.deepEqual(units[0].wordIds, ['w9']);
  assert.deepEqual(validateSyncedUnits(units), []);
  assert.match(validateSyncedUnits([units[0], units[0]]).join(), /duplicate day 1/);
  assert.match(validateSyncedUnits(await buildUnits(notion, [page('p3', 3, '  ')])).join(), /title/);
});

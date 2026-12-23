import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapBlockToTheory, mapBlocksToTheory, mapPageToUnit, sortUnits } from './sync-notion-units.mjs';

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

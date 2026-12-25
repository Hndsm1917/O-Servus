import { describe, expect, it } from 'vitest';
import { diffById, isEmpty } from './release-diff.js';

interface Item {
  id: string;
  text?: string;
  days: number[];
}
const a: Item = { id: 'a', text: 'one', days: [1] };
const b: Item = { id: 'b', text: 'two', days: [] };

describe('diffById', () => {
  it('tells added, changed and removed apart and names the fields', () => {
    const next = { ...a, text: 'uno', days: [1, 2] };
    expect(diffById([a, b], [next, { id: 'c', days: [] }])).toEqual({
      added: [{ id: 'c', days: [] }],
      changed: [{ before: a, after: next, fields: ['text', 'days'] }],
      removed: [b],
    });
  });

  it('sees a field that appears or goes away', () => {
    expect(diffById([a], [{ id: 'a', days: [1] }]).changed[0]?.fields).toEqual(['text']);
    expect(diffById([{ id: 'a', days: [1] }], [a]).changed[0]?.fields).toEqual(['text']);
  });

  it('does not mind the order of keys, the order of items or ignored fields', () => {
    const same = { days: [9], text: 'one', id: 'a' };
    expect(isEmpty(diffById([a, b], [b, same], ['days']))).toBe(true);
    expect(isEmpty(diffById([a, b], [b, same]))).toBe(false);
  });
});

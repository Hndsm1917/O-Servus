import { describe, expect, it } from 'vitest';
import { isDatabaseUnavailable } from './unavailable.filter.js';

describe('isDatabaseUnavailable', () => {
  it('recognises connection failures', () => {
    expect(isDatabaseUnavailable(Object.assign(new Error('x'), { code: 'ECONNREFUSED' }))).toBe(true);
    expect(isDatabaseUnavailable(Object.assign(new Error('x'), { code: '08006' }))).toBe(true);
    expect(isDatabaseUnavailable(new Error('timeout exceeded when trying to connect'))).toBe(true);
  });

  it.each(['3D000', '28P01', '28000', '57P03', '53300', '57P01', '08001'])('maps SQLSTATE %s', (code) => {
    expect(isDatabaseUnavailable(Object.assign(new Error('x'), { code }))).toBe(true);
  });

  it('does not hide ordinary errors', () => {
    expect(isDatabaseUnavailable(new Error('boom'))).toBe(false);
    expect(isDatabaseUnavailable(Object.assign(new Error('x'), { code: '23505' }))).toBe(false);
    expect(isDatabaseUnavailable('nope')).toBe(false);
  });
});

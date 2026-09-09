import { isPlausibleEmail } from './signup.model';

/**
 * The check exists to catch typos, not to police addresses — rejecting a real
 * one costs a sign-up, which is the whole point of the page.
 */
describe('isPlausibleEmail', () => {
  it('accepts ordinary addresses', () => {
    expect(isPlausibleEmail('anna@example.com')).toBe(true);
    expect(isPlausibleEmail('  anna@example.com  ')).toBe(true);
  });

  it('accepts the shapes a strict regex usually breaks on', () => {
    expect(isPlausibleEmail('anna+oeif@example.co.at')).toBe(true);
    expect(isPlausibleEmail('anna.berger@sub.domain.tirol')).toBe(true);
    expect(isPlausibleEmail('änna@example.at')).toBe(true);
  });

  it('rejects what is plainly not an address', () => {
    expect(isPlausibleEmail('')).toBe(false);
    expect(isPlausibleEmail('anna')).toBe(false);
    expect(isPlausibleEmail('anna@example')).toBe(false);
    expect(isPlausibleEmail('anna example.com')).toBe(false);
    expect(isPlausibleEmail('anna@@example.com')).toBe(false);
    expect(isPlausibleEmail('anna@example..com')).toBe(false);
  });
});

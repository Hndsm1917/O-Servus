import { normalisePlural } from './words-trainer';

/**
 * The plural check has to accept what someone actually types on a keyboard
 * without German layout, while still rejecting a genuinely wrong form.
 */
describe('normalisePlural', () => {
  const matches = (guess: string, answer: string) =>
    normalisePlural(guess) === normalisePlural(answer);

  it('accepts the answer with or without its article', () => {
    expect(matches('Tage', 'die Tage')).toBe(true);
    expect(matches('die Tage', 'die Tage')).toBe(true);
  });

  it('accepts ae/oe/ue/ss typed instead of umlauts', () => {
    expect(matches('Baeume', 'die Bäume')).toBe(true);
    expect(matches('die Aemter', 'die Ämter')).toBe(true);
    expect(matches('Boeden', 'die Böden')).toBe(true);
    expect(matches('Fuesse', 'die Füße')).toBe(true);
  });

  it('ignores case and surrounding whitespace', () => {
    expect(matches('  tage ', 'die Tage')).toBe(true);
  });

  it('still rejects a wrong plural', () => {
    expect(matches('Tagen', 'die Tage')).toBe(false);
    expect(matches('Taege', 'die Tage')).toBe(false);
    expect(matches('Kinder', 'die Kind')).toBe(false);
  });

  it('does not treat an empty guess as a match for a missing plural', () => {
    expect(normalisePlural('')).toBe('');
  });
});

import { TestBed } from '@angular/core/testing';

import { provideLearningData } from '../../../../../testing/learning-data';
import { WordsProgressService } from '../words-progress.service';
import { normalisePlural, WordsTrainer } from './words-trainer';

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

describe('WordsTrainer in a page that names the words itself', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('should go on after the last card when the words come back overnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 1, 12) });
    TestBed.configureTestingModule({ providers: [provideLearningData()] });
    TestBed.inject(WordsProgressService).markKnown('gender', 'tram');
    const fixture = TestBed.createComponent(WordsTrainer);
    fixture.componentRef.setInput('wordIds', ['tram']);
    fixture.componentRef.setInput('fixedMode', 'gender');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    host.querySelector<HTMLElement>('.trainer__done')?.focus();

    vi.setSystemTime(new Date(2026, 11, 2, 12));
    document.dispatchEvent(new Event('visibilitychange'));
    await fixture.whenStable();
    expect(host.querySelector('.trainer__term')?.textContent).toContain('Straßenbahn');
    // The message that had the focus is gone.
    expect(document.activeElement?.textContent?.trim()).toBe('der');
    host.remove();
  });
});

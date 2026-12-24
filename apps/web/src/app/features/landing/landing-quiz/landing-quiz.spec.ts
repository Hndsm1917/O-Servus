import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { axeViolations } from '../../../../testing/axe';
import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingQuiz } from './landing-quiz';

describe('LandingQuiz', () => {
  let fixture: ComponentFixture<LandingQuiz>;
  let host: HTMLElement;

  const texts = () => TestBed.inject(LocaleService).t().landing.quiz;
  const button = (label: string): HTMLButtonElement =>
    [...host.querySelectorAll('button')].find((item) => item.textContent?.trim() === label)!;
  const press = async (label: string): Promise<void> => {
    button(label).click();
    await fixture.whenStable();
  };
  const result = (): string => host.querySelector('.quiz__result')?.textContent ?? '';

  beforeEach(async () => {
    localStorage.clear();
    fixture = TestBed.createComponent(LandingQuiz);
    host = fixture.nativeElement as HTMLElement;
    // Focus only moves inside the document.
    document.body.append(host);
    await fixture.whenStable();
  });

  afterEach(() => host.remove());

  it('should leave focus alone until the visitor plays', () => {
    expect(host.contains(document.activeElement)).toBe(false);
  });

  it('should have a text for every phrase, in both languages', () => {
    const locale = TestBed.inject(LocaleService);

    for (const language of ['en', 'de'] as const) {
      locale.setLocale(language);
      expect(texts().rounds).toHaveLength(fixture.componentInstance['phrases'].length);
      for (const { answer, wrong } of texts().rounds) expect(new Set([answer, ...wrong]).size).toBe(3);
    }
  });

  it('should confirm a right answer and explain the word', async () => {
    const live = host.querySelector('.quiz__result');
    await press(texts().rounds[0].answer);

    expect(host.querySelector('.quiz__result')).toBe(live);
    expect(result()).toContain(texts().right);
    expect(result()).toContain('das Sackerl');
    expect(result()).toContain('die Tüte');
    expect(document.activeElement).toBe(button(texts().next));
    expect(await axeViolations(host)).toEqual([]);
  });

  it('should keep the verdict when the language changes', async () => {
    await press(texts().rounds[0].answer);
    TestBed.inject(LocaleService).setLocale('de');
    await fixture.whenStable();

    expect(result()).toContain(texts().right);
    expect(result()).not.toContain(texts().wrong);
  });

  it('should announce the verdict and mark the German parts', async () => {
    expect(host.querySelector('.quiz__result')?.getAttribute('aria-live')).toBe('polite');
    await press(texts().rounds[0].answer);

    for (const part of ['.quiz__bubble', '.quiz__term', '.quiz__other span']) {
      expect(host.querySelector<HTMLElement>(part)?.lang).toBe('de');
    }
  });

  it('should explain the word after a wrong answer too', async () => {
    await press(texts().rounds[0].wrong[0]);

    expect(result()).toContain(texts().wrong);
    expect(result()).not.toContain(texts().right);
    expect(result()).toContain('das Sackerl');
  });

  it('should go through all phrases, end with the words and start over', async () => {
    for (const [index, round] of texts().rounds.entries()) {
      expect(host.querySelectorAll('.quiz__option')).toHaveLength(3);
      if (index > 0) expect(document.activeElement).toBe(host.querySelector('.quiz__option'));

      await press(round.answer);
      expect(result()).toContain(texts().right);
      await press(index < 2 ? texts().next : texts().finish);
    }

    expect(host.querySelectorAll('.quiz__card')).toHaveLength(3);
    expect(document.activeElement?.textContent).toBe(texts().doneTitle);
    expect(host.querySelector('a')?.getAttribute('href')).toBe('#signup');
    expect(await axeViolations(host)).toEqual([]);

    await press(texts().again);

    expect(host.textContent).toContain(texts().rounds[0].question);
    expect(document.activeElement).toBe(host.querySelector('.quiz__option'));
  });

  it('should not let a held Enter click through the game', () => {
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true });
    const first = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    host.querySelector('.quiz__option')?.dispatchEvent(held);
    host.querySelector('.quiz__option')?.dispatchEvent(first);

    expect(held.defaultPrevented).toBe(true);
    expect(first.defaultPrevented).toBe(false);
  });
});

import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../testing/axe';
import { LandingPage } from './landing-page';

describe('LandingPage', () => {
  let fixture: ComponentFixture<LandingPage>;
  let host: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(LandingPage);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('should open with something to do, in the learning surface', () => {
    const quiz = host.querySelector<HTMLElement>('.stage .quiz');

    expect(quiz?.dataset['surface']).toBe('learning');
    expect(quiz?.querySelectorAll('.quiz__option')).toHaveLength(3);
  });

  it('should lead every in-page link to a section that can take focus', () => {
    const links = [...host.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(host.querySelector(link.getAttribute('href') ?? '')?.getAttribute('tabindex')).toBe('-1');
    }
  });

  it('should lead into the product itself', () => {
    expect(host.querySelector('app-landing-day a')?.getAttribute('href')).toBe('/learning/trainer');
  });

  it('should show every word pair with a named drawing and mark both words as German', () => {
    const cards = [...host.querySelectorAll('.word-pair')];

    expect(cards).toHaveLength(6);
    for (const card of cards) {
      expect(card.querySelector('[role="img"]')?.getAttribute('aria-label')).toBeTruthy();
      expect(card.querySelector('.word-pair__term')?.getAttribute('lang')).toBe('de');
      expect(card.querySelector('.word-pair__standard')?.getAttribute('lang')).toBe('de');
    }
  });

  it('should give every step of the day a German still that assistive tech skips', () => {
    const stills = [...host.querySelectorAll<HTMLElement>('.day__item .day__still')];

    expect(stills).toHaveLength(3);
    for (const still of stills) {
      expect(still.getAttribute('aria-hidden')).toBe('true');
      expect(still.lang).toBe('de');
    }
  });

  it('should keep the answers folded until they are asked for', () => {
    const answers = [...host.querySelectorAll<HTMLDetailsElement>('.faq')];

    expect(answers.length).toBeGreaterThan(0);
    expect(answers.some((answer) => answer.open)).toBe(false);
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);
});

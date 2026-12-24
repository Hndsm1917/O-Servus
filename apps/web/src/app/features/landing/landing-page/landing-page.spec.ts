import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { axeViolations } from '../../../../testing/axe';
import { LandingPage } from './landing-page';

describe('LandingPage', () => {
  let fixture: ComponentFixture<LandingPage>;
  let host: HTMLElement;

  beforeEach(() => {
    localStorage.clear();
    fixture = TestBed.createComponent(LandingPage);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('should open with a working exercise in the learning surface', () => {
    const task = host.querySelector<HTMLElement>('.stage .demo-task');

    expect(task?.dataset['surface']).toBe('learning');
    expect(task?.querySelectorAll('input[type="radio"]')).toHaveLength(3);
  });

  it('should lead every in-page link to a section that can take focus', () => {
    const links = [...host.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];

    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(host.querySelector(link.getAttribute('href') ?? '')?.getAttribute('tabindex')).toBe('-1');
    }
  });

  it('should mark every Austrian and German word as German', () => {
    const terms = [...host.querySelectorAll('.word-pair__term')];

    expect(terms).toHaveLength(8);
    expect(terms.every((term) => term.getAttribute('lang') === 'de')).toBe(true);
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  });
});

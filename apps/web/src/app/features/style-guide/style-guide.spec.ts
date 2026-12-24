import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../testing/axe';
import { StyleGuide } from './style-guide';

describe('StyleGuide', () => {
  let fixture: ComponentFixture<StyleGuide>;
  let host: HTMLElement;

  const surface = (): string | null | undefined =>
    host.querySelector('.style-guide')?.getAttribute('data-surface');
  const surfaceButtons = (): HTMLButtonElement[] => [
    ...host.querySelectorAll<HTMLButtonElement>('.style-guide__switch:first-child button')
  ];

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [StyleGuide], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(StyleGuide);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('should open on the landing surface with its own components', () => {
    expect(surface()).toBe('landing');
    expect(host.querySelector('.stage')).not.toBeNull();
    expect(host.querySelector('.panel')).toBeNull();
  });

  it('should switch the whole page to the learning surface', () => {
    surfaceButtons()[1].click();
    fixture.detectChanges();

    expect(surface()).toBe('learning');
    expect(host.querySelector('.stage')).toBeNull();
    expect(host.querySelector('.panel')).not.toBeNull();
    expect(surfaceButtons().map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });

  it('should keep the exercise on the landing in the learning surface', () => {
    expect(host.querySelector('.stage .demo-task')?.getAttribute('data-surface')).toBe('learning');
  });

  it('should have no WCAG 2.2 AA violations axe can see, on either surface', async () => {
    expect(await axeViolations(host)).toEqual([]);

    surfaceButtons()[1].click();
    fixture.detectChanges();

    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);
});

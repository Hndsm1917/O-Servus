import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { axeViolations } from '../../../../testing/axe';
import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingPath } from './landing-path';

describe('LandingPath', () => {
  let fixture: ComponentFixture<LandingPath>;
  let host: HTMLElement;

  const stops = (): HTMLButtonElement[] => [...host.querySelectorAll<HTMLButtonElement>('.path__stop')];
  const detail = (): string => host.querySelector('.path__detail')?.textContent ?? '';

  beforeEach(() => {
    localStorage.clear();
    fixture = TestBed.createComponent(LandingPath);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
  });

  it('should have a text for every level, in both languages', () => {
    const locale = TestBed.inject(LocaleService);

    for (const language of ['en', 'de'] as const) {
      locale.setLocale(language);
      expect(locale.t().landing.path.levels).toHaveLength(stops().length);
    }
  });

  it('should tell what the chosen level is good for', async () => {
    const levels = TestBed.inject(LocaleService).t().landing.path.levels;
    expect(detail()).toContain(levels[0].canDo);
    expect(host.querySelector('.path__detail')?.getAttribute('aria-live')).toBe('polite');

    stops()[2].click();
    fixture.detectChanges();

    expect(detail()).toContain('B1');
    expect(detail()).toContain(levels[2].canDo);
    expect(detail()).toContain(levels[2].exam);
    expect(stops().map((stop) => stop.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false'
    ]);
    expect(await axeViolations(host)).toEqual([]);
  });
});

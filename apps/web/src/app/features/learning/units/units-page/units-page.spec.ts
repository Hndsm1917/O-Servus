import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { NO_ANSWER_YET, provideLearningData } from '../../../../../testing/learning-data';
import { UnitsPage } from './units-page';

describe('UnitsPage', () => {
  let fixture: ComponentFixture<UnitsPage>;
  let host: HTMLElement;

  const setUp = (files: Record<string, unknown> = {}): void => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData(files)] });
    fixture = TestBed.createComponent(UnitsPage);
    host = fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    setUp();
    await fixture.whenStable();
  });

  it('should tell a course that could not be loaded from one without days', async () => {
    setUp({ 'data/units.json': undefined });
    await fixture.whenStable();
    expect(host.querySelector('.notice--warning')?.textContent).toContain('could not be loaded');
    expect(host.querySelector('app-course-empty')).toBeNull();

    setUp({ 'data/units.json': [] });
    await fixture.whenStable();
    expect(host.querySelector('.notice--warning')).toBeNull();
    expect(host.querySelector('app-course-empty')).not.toBeNull();

    setUp({ 'data/units.json': NO_ANSWER_YET });
    fixture.detectChanges();
    expect(host.querySelector('.page__empty')?.textContent).toContain('Loading');
    expect(host.querySelector('app-course-empty')).toBeNull();
  });

  it('should list the days of a week as links', () => {
    expect(host.querySelectorAll('.units__card')).toHaveLength(1);
    expect(host.querySelector('.units__card')?.textContent).toContain('First steps');
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);
});

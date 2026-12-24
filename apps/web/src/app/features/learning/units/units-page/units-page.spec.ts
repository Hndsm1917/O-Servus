import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { provideLearningData } from '../../../../../testing/learning-data';
import { UnitsPage } from './units-page';

describe('UnitsPage', () => {
  let fixture: ComponentFixture<UnitsPage>;
  let host: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(UnitsPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should list the days of a week as links', () => {
    expect(host.querySelectorAll('.units__card')).toHaveLength(1);
    expect(host.querySelector('.units__card')?.textContent).toContain('First steps');
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);
});

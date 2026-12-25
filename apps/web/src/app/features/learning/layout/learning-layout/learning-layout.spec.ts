import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { axeViolations } from '../../../../../testing/axe';
import { provideLearningData } from '../../../../../testing/learning-data';
import { LearningLayout } from './learning-layout';

describe('LearningLayout', () => {
  let host: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    const fixture = TestBed.createComponent(LearningLayout);
    await fixture.whenStable();
    host = fixture.nativeElement as HTMLElement;
  });

  it('should put the whole area on the learning surface', () => {
    const surface = host.querySelector('[data-surface="learning"]');

    expect(surface?.querySelector('app-aside')).not.toBeNull();
    expect(surface?.querySelector('main')).not.toBeNull();
  });

  it('should have a main that the skip link can move focus to', () => {
    expect(host.querySelector('main')?.id).toBe('main-content');
    expect(host.querySelector('main')?.getAttribute('tabindex')).toBe('-1');
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  });
});

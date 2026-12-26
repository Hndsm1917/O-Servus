import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { axeViolations } from '../../../../../testing/axe';
import { fillStorage } from '../../../../../testing/full-storage';
import { provideLearningData } from '../../../../../testing/learning-data';
import { UnitsProgressService } from '../../units/units-progress.service';
import { LearningLayout } from './learning-layout';

describe('LearningLayout', () => {
  let fixture: ComponentFixture<LearningLayout>;
  let host: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(LearningLayout);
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

  it('should say on every page that something is not saved, and take no room otherwise', async () => {
    const status = host.querySelector('main > app-save-status')!;
    expect(status.classList).toContain('save-status--empty');

    const { makeRoom } = fillStorage();
    TestBed.inject(UnitsProgressService).markCompleted('e1');
    await fixture.whenStable();
    expect(status.classList).not.toContain('save-status--empty');
    expect(status.querySelector('[role="status"]')?.textContent).toContain('After a reload the latest changes are gone.');
    expect(await axeViolations(host)).toEqual([]);

    makeRoom();
    TestBed.inject(UnitsProgressService).markCompleted('e2');
    await fixture.whenStable();
    expect(status.textContent?.trim()).toBe('');
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(host)).toEqual([]);
  });
});

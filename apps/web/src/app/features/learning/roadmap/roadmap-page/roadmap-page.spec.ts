import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { provideLearningData } from '../../../../../testing/learning-data';
import { RoadmapPage } from './roadmap-page';

describe('RoadmapPage', () => {
  let fixture: ComponentFixture<RoadmapPage>;
  let host: HTMLElement;

  beforeEach(async () => {
    localStorage.clear();
    stubDialog();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(RoadmapPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should start with only the level open that has something to do', () => {
    const levels = [...host.querySelectorAll('details')];

    // The learner's level is A2 by default, but A2 has no material yet.
    expect(levels.map((level) => level.open)).toEqual([true, false]);
    // What a folded level is about stays in view.
    expect(levels[1].querySelector('summary')?.textContent).toContain('Subtitle');
  });

  it('should keep the space between the label of the goal and its text', () => {
    expect(host.querySelector('.roadmap__body .panel__text')?.textContent).toContain('Level goal: Goal');
  });

  it('should say the status of a topic in words', () => {
    const status = host.querySelector('.roadmap-node__status')?.textContent?.replace(/\s+/g, ' ').trim();

    expect(status).toBe('Available · 0 / 1');
  });

  it('should show a topic and the exam in the drawer', async () => {
    for (const [selector, heading] of [
      ['.roadmap-node', 'A1-topic'],
      ['.roadmap-node--exam', 'Exam']
    ]) {
      host.querySelector<HTMLButtonElement>(selector)?.click();
      await fixture.whenStable();
      expect(host.querySelector('dialog h2')?.textContent).toBe(heading);
      expect(await axeViolations(host)).toEqual([]);

      host.querySelector<HTMLButtonElement>('dialog button')?.click();
      await fixture.whenStable();
      expect(host.querySelector('dialog')).toBeNull();
    }
  }, AXE_PAGE_TIMEOUT);
});

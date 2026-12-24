import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { provideLearningData } from '../../../../../testing/learning-data';
import { LexiconPage } from './lexicon-page';

describe('LexiconPage', () => {
  let fixture: ComponentFixture<LexiconPage>;
  let host: HTMLElement;

  const rows = (): HTMLButtonElement[] => [...host.querySelectorAll<HTMLButtonElement>('.lexeme-row')];

  beforeEach(async () => {
    localStorage.clear();
    stubDialog();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(LexiconPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should label an Austrian word without the look of a mistake', () => {
    const badges = [...host.querySelectorAll('.badge')];

    expect(rows()).toHaveLength(2);
    expect(badges.map((badge) => badge.className)).toEqual(['badge badge--label']);
  });

  it('should offer only the levels the learner has reached', () => {
    const levels = [...host.querySelectorAll('.toggle-group')][0].querySelectorAll('button');

    expect([...levels].slice(1).map((button) => button.textContent?.trim())).toEqual(['A1', 'A2']);
  });

  it('should open the word in a drawer and close it again', async () => {
    rows()[1].click();
    await fixture.whenStable();

    const dialog = host.querySelector('dialog');
    expect(dialog?.querySelector('h2')?.textContent).toBe('die Straßenbahn');
    expect(await axeViolations(host)).toEqual([]);

    dialog?.querySelector('button')?.click();
    await fixture.whenStable();
    expect(host.querySelector('dialog')).toBeNull();
  }, AXE_PAGE_TIMEOUT);
});

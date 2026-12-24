import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { provideLearningData } from '../../../../../testing/learning-data';
import { TrainerPage } from './trainer-page';

describe('TrainerPage', () => {
  let fixture: ComponentFixture<TrainerPage>;
  let host: HTMLElement;

  const press = async (text: string): Promise<void> => {
    [...host.querySelectorAll('button')]
      .find((button) => button.textContent?.trim().startsWith(text))
      ?.click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideLearningData()] });
    fixture = TestBed.createComponent(TrainerPage);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should have no WCAG 2.2 AA violations axe can see, with decks and in a session', async () => {
    expect(await axeViolations(host)).toEqual([]);
    await press('Day 1');
    expect(await axeViolations(host)).toEqual([]);
  }, AXE_PAGE_TIMEOUT);

  it('should keep focus when a deck is opened and when it is left', async () => {
    await press('Day 1');
    expect(host.querySelector('app-words-trainer')).not.toBeNull();
    expect(document.activeElement).toBe(host.querySelector('h1'));

    await press('Show translation');
    await press('Change deck');
    expect(host.querySelector('app-deck-picker')).not.toBeNull();
    expect(document.activeElement).toBe(host.querySelector('h1'));
  });

  it('should walk through a gender question without losing focus', async () => {
    await press('Gender');
    await press('Day 1');
    await press('der');

    // Neither of the two words is masculine.
    expect(host.querySelector('.trainer__result .notice--danger')).not.toBeNull();
    expect(document.activeElement?.textContent?.trim()).toBe('Next');

    await press('Next');
    expect(host.querySelector('.trainer__result .notice')).toBeNull();
    expect(document.activeElement?.textContent?.trim()).toBe('der');
  });

  it('should ask for a plural instead of disabling the button', async () => {
    await press('Plural');
    await press('Day 1');
    await press('Check');

    expect(host.querySelector('.trainer__result .notice--warning')).not.toBeNull();

    await press('ä');
    expect(host.querySelector('.trainer__result .notice')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('.trainer__plural input'));
  });
});

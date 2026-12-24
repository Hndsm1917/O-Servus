import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { provideLearningData } from '../../../../../testing/learning-data';
import { WordsProgressService } from '../words-progress.service';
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

  it('should ask again on every press, so that a screen reader hears it again', async () => {
    await press('Plural');
    await press('Day 1');
    await press('Check');
    const first = host.querySelector('.trainer__result .notice');
    await press('Check');

    expect(host.querySelector('.trainer__result .notice')).not.toBeNull();
    expect(host.querySelector('.trainer__result .notice')).not.toBe(first);
  });

  it('should end on the message, not on the button that wipes the progress', async () => {
    await press('Day 1');
    await press('Show translation');
    await press('Knew it');
    await press('Show translation');
    await press('Knew it');

    const progress = TestBed.inject(WordsProgressService);
    expect(document.activeElement).toBe(host.querySelector('.trainer__done'));
    expect([...progress.known('translation')()].sort()).toEqual(['bag', 'tram']);
    expect(progress.missed('translation')().size).toBe(0);
  });

  it('should keep a word that was not known for later', async () => {
    await press('Day 1');
    await press('Show translation');
    await press('Didn');

    const progress = TestBed.inject(WordsProgressService);
    expect(progress.known('translation')().size).toBe(0);
    expect(progress.missed('translation')().size).toBe(1);
  });

  it('should count a right article as known and a wrong one as missed', async () => {
    await press('Gender');
    await press('Day 1');
    const isTram = () => host.querySelector('.trainer__term')?.textContent?.includes('Straßenbahn');
    const progress = TestBed.inject(WordsProgressService);

    await press(isTram() ? 'die' : 'das');
    expect(host.querySelector('.trainer__result .notice--success')).not.toBeNull();
    expect(progress.known('gender')().size).toBe(1);
    expect(progress.missed('gender')().size).toBe(0);

    await press('Next');
    await press('der');
    expect(progress.known('gender')().size).toBe(1);
    expect(progress.missed('gender')().size).toBe(1);
    expect(host.querySelector('app-words-trainer')?.textContent).toContain('Score: 1 / 2');
  });

  it('should take one step per press of Enter, however long it is held', async () => {
    await press('Day 1');
    const button = host.querySelector('.trainer__card button')!;
    const enter = (repeat: boolean) => {
      const event = new KeyboardEvent('keydown', { key: 'Enter', repeat, bubbles: true, cancelable: true });
      button.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(enter(false)).toBe(false);
    expect(enter(true)).toBe(true);
  });

  it('should return focus to the page when a playlist is deleted from the drawer', async () => {
    stubDialog({ reportsClose: false });
    await press('Create playlist');
    expect(host.querySelector('dialog')).not.toBeNull();
    await press('Delete playlist');

    expect(host.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(host.querySelector('h1'));
  });
});

import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { DemoTask } from './demo-task';

describe('DemoTask', () => {
  let fixture: ComponentFixture<DemoTask>;
  let host: HTMLElement;
  let solved: number;

  const options = (): HTMLInputElement[] => [...host.querySelectorAll('input')];
  const press = (): void => {
    host.querySelector('button')?.click();
    fixture.detectChanges();
  };
  const choose = (value: string): void => {
    options()
      .find((option) => option.value === value)
      ?.click();
    fixture.detectChanges();
  };

  beforeEach(() => {
    localStorage.clear();
    solved = 0;
    fixture = TestBed.createComponent(DemoTask);
    fixture.componentRef.setInput('name', 'spec');
    fixture.componentInstance.solved.subscribe(() => solved++);
    fixture.detectChanges();
    host = fixture.nativeElement as HTMLElement;
    // Focus only moves inside the document.
    document.body.append(host);
  });

  afterEach(() => host.remove());

  it('should ask for an answer instead of disabling the button', () => {
    press();

    expect(host.querySelector('.notice--warning')).not.toBeNull();
    expect(options().some((option) => option.disabled)).toBe(false);
  });

  it('should accept the right article and report it once', () => {
    choose('dem');
    press();

    expect(host.querySelector('.choice--correct')?.textContent).toContain('dem');
    expect(host.querySelector('.notice--success')).not.toBeNull();
    expect(solved).toBe(1);
  });

  it('should mark a wrong article and reopen the question on the next press', () => {
    choose('den');
    press();

    expect(host.querySelector('.choice--incorrect')?.textContent).toContain('den');
    expect(host.querySelector('.notice--danger')).not.toBeNull();
    expect(options().every((option) => option.disabled)).toBe(true);
    expect(solved).toBe(0);

    press();

    expect(host.querySelector('.notice')).toBeNull();
    expect(options().some((option) => option.disabled)).toBe(false);
  });

  it('should move focus from the option to the button when the options lock', () => {
    choose('dem');
    options()[0].focus();
    // Enter on a radio submits the form without a click on the button.
    host.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();

    expect(document.activeElement).toBe(host.querySelector('button'));
  });

  it('should announce the verdict in a live region that was there before it', () => {
    const live = host.querySelector('[aria-live="polite"]');
    expect(live?.textContent?.trim()).toBe('');

    choose('dem');
    press();

    expect(host.querySelector('[aria-live="polite"]')).toBe(live);
    expect(live?.querySelector('.notice--success')).not.toBeNull();
  });

  it('should tie the options to their sentence and mark both as German', () => {
    const sentence = host.querySelector('.demo-task__sentence');

    expect(sentence?.id).toBe('spec-sentence');
    expect(host.querySelector('fieldset')?.getAttribute('aria-describedby')).toBe('spec-sentence');
    expect(sentence?.getAttribute('lang')).toBe('de');
    expect([...host.querySelectorAll('.choice__text')].map((text) => text.getAttribute('lang')))
      .toEqual(['de', 'de', 'de']);
    expect(options().every((option) => option.name === 'spec')).toBe(true);
  });

  it('should put the chosen article into the sentence', () => {
    choose('der');

    expect(host.querySelector('.demo-task__sentence')?.textContent).toBe('Ich fahre mit der Bus.');
  });
});

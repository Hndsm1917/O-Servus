import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { SpeakingExercise } from '@o-servus/shared';

import { axeViolations } from '../../../../../../testing/axe';
import { ExerciseSpeaking } from './exercise-speaking';

const SPEAKING: SpeakingExercise = {
  id: 's1',
  type: 'speaking',
  instructions: 'Sprich',
  prompts: ['Was hast du gestern gemacht?'],
  checklist: ['Perfekt benutzt', 'Partizip korrekt']
};

describe('ExerciseSpeaking', () => {
  let fixture: ComponentFixture<ExerciseSpeaking>;
  let el: HTMLElement;
  let completed: number;

  const checkboxes = () => Array.from(el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
  const doneButton = () => el.querySelector<HTMLButtonElement>('.speaking__done-btn');

  async function tick(index: number) {
    checkboxes()[index].click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ExerciseSpeaking] });
    fixture = TestBed.createComponent(ExerciseSpeaking);
    el = fixture.nativeElement as HTMLElement;
    completed = 0;
    fixture.componentInstance.completed.subscribe(() => completed++);
    fixture.componentRef.setInput('exercise', SPEAKING);
    await fixture.whenStable();
  });

  it('should say what is missing until every checklist item is ticked', async () => {
    await tick(0);
    doneButton()?.click();
    await fixture.whenStable();

    expect(completed).toBe(0);
    const first = el.querySelector('.speaking__hint .notice--warning');
    expect(first).not.toBeNull();

    // Pressed again, it is a new message, so that a screen reader says it again.
    doneButton()?.click();
    await fixture.whenStable();
    expect(el.querySelector('.speaking__hint .notice--warning')).not.toBeNull();
    expect(el.querySelector('.speaking__hint .notice--warning')).not.toBe(first);

    await tick(1);
    expect(el.querySelector('.speaking__hint .notice--warning')).toBeNull();
    doneButton()?.click();
    await fixture.whenStable();
    expect(completed).toBe(1);
  });

  it('should not complete after un-ticking an item', async () => {
    await tick(0);
    await tick(1);
    await tick(1);
    doneButton()?.click();
    await fixture.whenStable();
    expect(completed).toBe(0);
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(el)).toEqual([]);
  });

  it('should emit completed exactly once and lock the checklist', async () => {
    await tick(0);
    await tick(1);
    doneButton()?.click();
    await fixture.whenStable();

    expect(completed).toBe(1);
    expect(doneButton()).toBeNull();
    expect(checkboxes().every((box) => box.disabled)).toBe(true);
    expect(document.activeElement).toBe(el.querySelector('.notice--success'));
  });

  it('should reset when the exercise changes', async () => {
    await tick(0);
    await tick(1);
    doneButton()?.click();
    fixture.componentRef.setInput('exercise', { ...SPEAKING, id: 's2' });
    await fixture.whenStable();

    expect(checkboxes().every((box) => !box.checked && !box.disabled)).toBe(true);
    expect(doneButton()).not.toBeNull();
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { SpeakingExercise } from '@o-servus/shared';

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

  it('should keep the done button disabled until every checklist item is ticked', async () => {
    expect(doneButton()?.disabled).toBe(true);
    await tick(0);
    expect(doneButton()?.disabled).toBe(true);
    await tick(1);
    expect(doneButton()?.disabled).toBe(false);
    expect(completed).toBe(0);
  });

  it('should disable the button again after un-ticking an item', async () => {
    await tick(0);
    await tick(1);
    await tick(1);
    expect(doneButton()?.disabled).toBe(true);
  });

  it('should emit completed exactly once and locks the checklist', async () => {
    await tick(0);
    await tick(1);
    doneButton()?.click();
    await fixture.whenStable();

    expect(completed).toBe(1);
    expect(doneButton()).toBeNull();
    expect(checkboxes().every((box) => box.disabled)).toBe(true);
  });

  it('should reset when the exercise changes', async () => {
    await tick(0);
    await tick(1);
    doneButton()?.click();
    fixture.componentRef.setInput('exercise', { ...SPEAKING, id: 's2' });
    await fixture.whenStable();

    expect(checkboxes().every((box) => !box.checked && !box.disabled)).toBe(true);
    expect(doneButton()?.disabled).toBe(true);
  });
});

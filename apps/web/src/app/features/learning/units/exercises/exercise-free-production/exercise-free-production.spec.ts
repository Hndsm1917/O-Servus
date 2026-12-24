import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { FreeProductionExercise } from '@o-servus/shared';

import { axeViolations } from '../../../../../../testing/axe';
import { ExerciseFreeProduction } from './exercise-free-production';

const FREE: FreeProductionExercise = {
  id: 'f1',
  type: 'free-production',
  instructions: 'Schreibe',
  minSentences: 2,
  sampleAnswers: ['Ich bin gestern ins Kino gegangen.'],
  checklist: ['Perfekt']
};

describe('ExerciseFreeProduction', () => {
  let fixture: ComponentFixture<ExerciseFreeProduction>;
  let el: HTMLElement;
  let completed: number;

  const doneButton = () => el.querySelector<HTMLButtonElement>('.free-production__actions .btn--primary');

  async function write(value: string) {
    const area = el.querySelector<HTMLTextAreaElement>('textarea')!;
    area.value = value;
    area.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ExerciseFreeProduction] });
    fixture = TestBed.createComponent(ExerciseFreeProduction);
    el = fixture.nativeElement as HTMLElement;
    completed = 0;
    fixture.componentInstance.completed.subscribe(() => completed++);
    fixture.componentRef.setInput('exercise', FREE);
    await fixture.whenStable();
  });

  it('should name the text field after the task', () => {
    const [label] = el.querySelector('textarea')?.labels ?? [];

    expect(label?.textContent).toBe('Schreibe');
  });

  it('should count only non-blank lines as sentences', async () => {
    await write('Satz eins.\n\n   \nSatz zwei.');
    expect(el.querySelector('.free-production__counter')?.textContent).toContain('2 / 2');
  });

  it('should ask for more sentences until minSentences is reached', async () => {
    await write('Nur ein Satz.');
    doneButton()?.click();
    await fixture.whenStable();
    const first = el.querySelector('.notice--warning');
    expect(first).not.toBeNull();

    // Pressed again, it is a new message, so that a screen reader says it again.
    doneButton()?.click();
    await fixture.whenStable();
    expect(el.querySelector('.notice--warning')).not.toBeNull();
    expect(el.querySelector('.notice--warning')).not.toBe(first);

    await write('Ein Satz.\nZwei Sätze.');
    expect(el.querySelector('.notice--warning')).toBeNull();
  });

  it('should have no WCAG 2.2 AA violations axe can see', async () => {
    expect(await axeViolations(el)).toEqual([]);
  });

  it('should emit completed exactly once and lock the textarea', async () => {
    await write('Ein Satz.\nZwei Sätze.');
    doneButton()?.click();
    await fixture.whenStable();

    expect(completed).toBe(1);
    expect(doneButton()).toBeNull();
    expect(el.querySelector<HTMLTextAreaElement>('textarea')?.disabled).toBe(true);
  });

  it('should not emit when below the threshold', async () => {
    await write('Nur ein Satz.');
    doneButton()?.click();
    await fixture.whenStable();
    expect(completed).toBe(0);
  });

  it('should reset text and unlock when the done input flips back to false', async () => {
    fixture.componentRef.setInput('done', false);
    await write('Ein Satz.\nZwei Sätze.');
    fixture.componentRef.setInput('done', true);
    await fixture.whenStable();
    doneButton()?.click();
    await fixture.whenStable();
    expect(el.querySelector<HTMLTextAreaElement>('textarea')?.disabled).toBe(true);

    fixture.componentRef.setInput('done', false);
    await fixture.whenStable();

    const area = el.querySelector<HTMLTextAreaElement>('textarea')!;
    expect(area.disabled).toBe(false);
    expect(area.value).toBe('');
    expect(doneButton()).not.toBeNull();
  });

  it('should toggle sample answers', async () => {
    expect(el.querySelector('.free-production__samples')).toBeNull();
    el.querySelector<HTMLButtonElement>('.btn--ghost')?.click();
    await fixture.whenStable();
    expect(el.querySelector('.free-production__samples')).not.toBeNull();
  });
});

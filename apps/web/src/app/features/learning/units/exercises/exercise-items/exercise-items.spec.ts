import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { GapFillExercise, MultipleChoiceExercise, TransformExercise } from '@o-servus/shared';

import { ExerciseItems } from './exercise-items';

const TRANSFORM: TransformExercise = {
  id: 't1',
  type: 'transform',
  instructions: 'Perfekt',
  items: [
    { stimulus: 'ich gehe', answer: 'ich bin gegangen' },
    { stimulus: 'er isst', answer: 'er hat gegessen', accepted: ['er hat gegessen.', 'Er hat gegessen'] }
  ]
};

const GAP_FILL: GapFillExercise = {
  id: 'g1',
  type: 'gap-fill',
  instructions: 'Lücke',
  items: [{ textBefore: 'Ich', textAfter: 'Pizza.', hint: 'essen', answer: 'habe', accepted: ['hab'] }]
};

const MULTIPLE_CHOICE: MultipleChoiceExercise = {
  id: 'm1',
  type: 'multiple-choice',
  instructions: 'Wähle',
  items: [
    { prompt: 'Ich ___ müde.', options: ['bin', 'habe'], correctIndex: 0 },
    { prompt: 'Er ___ Hunger.', options: ['ist', 'hat', 'wird'], correctIndex: 1 }
  ]
};

describe('ExerciseItems', () => {
  let fixture: ComponentFixture<ExerciseItems>;
  let completed: number;
  let el: HTMLElement;

  async function setup(exercise: TransformExercise | GapFillExercise | MultipleChoiceExercise) {
    TestBed.configureTestingModule({ imports: [ExerciseItems] });
    fixture = TestBed.createComponent(ExerciseItems);
    completed = 0;
    fixture.componentInstance.completed.subscribe(() => completed++);
    el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('exercise', exercise);
    await fixture.whenStable();
  }

  async function type(index: number, value: string) {
    const inputs = el.querySelectorAll<HTMLInputElement>('input[type="text"]');
    inputs[index].value = value;
    inputs[index].dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function choose(item: number, option: number) {
    const groups = el.querySelectorAll('.exercise-items__options');
    groups[item].querySelectorAll<HTMLButtonElement>('button')[option].click();
    await fixture.whenStable();
  }

  async function check() {
    el.querySelector<HTMLButtonElement>('.exercise-items__footer button')?.click();
    await fixture.whenStable();
  }

  const itemClass = (i: number) => el.querySelectorAll('.exercise-items__item')[i].className;

  describe('transform / gap-fill answers', () => {
    it('should ignore case, surrounding and repeated whitespace', async () => {
      await setup(TRANSFORM);
      await type(0, '  Ich   BIN gegangen ');
      await type(1, 'er hat gegessen');
      await check();

      expect(completed).toBe(1);
    });

    it('should accept any variant listed in accepted[]', async () => {
      await setup(TRANSFORM);
      await type(0, 'ich bin gegangen');
      await type(1, 'er hat gegessen.');
      await check();

      expect(completed).toBe(1);
    });

    it('should accept accepted[] variants in gap-fill', async () => {
      await setup(GAP_FILL);
      await type(0, 'Hab');
      await check();

      expect(completed).toBe(1);
    });

    it('should mark wrong items, does not complete, and allows retry', async () => {
      await setup(TRANSFORM);
      await type(0, 'ich bin gegangen');
      await type(1, 'er hat gegesst');
      await check();

      expect(completed).toBe(0);
      expect(itemClass(0)).toContain('--correct');
      expect(itemClass(1)).toContain('--incorrect');
      expect(el.querySelector('[aria-live="polite"]')).not.toBeNull();

      await type(1, 'er hat gegessen');
      await check();
      expect(completed).toBe(1);
    });

    it('should treat empty answers as incorrect', async () => {
      await setup(GAP_FILL);
      await check();

      expect(completed).toBe(0);
      expect(itemClass(0)).toContain('--incorrect');
    });
  });

  describe('multiple-choice', () => {
    it('should complete only when every item has its correctIndex selected', async () => {
      await setup(MULTIPLE_CHOICE);
      await choose(0, 0);
      await choose(1, 0);
      await check();

      expect(completed).toBe(0);
      expect(itemClass(0)).toContain('--correct');
      expect(itemClass(1)).toContain('--incorrect');

      await choose(1, 1);
      await check();
      expect(completed).toBe(1);
    });

    it('should treat unanswered items as incorrect', async () => {
      await setup(MULTIPLE_CHOICE);
      await check();

      expect(completed).toBe(0);
    });
  });

  describe('completion', () => {
    it('should emit completed exactly once and locks further checks', async () => {
      await setup(GAP_FILL);
      await type(0, 'habe');
      await check();
      await check();

      expect(completed).toBe(1);
      expect(el.querySelector('.exercise-items__footer button')).toBeNull();
    });

    it('should lock multiple-choice selection after completion', async () => {
      await setup(MULTIPLE_CHOICE);
      await choose(0, 0);
      await choose(1, 1);
      await check();
      await choose(0, 1);

      const pressed = el.querySelectorAll('.exercise-items__options')[0].querySelectorAll('button')[0];
      expect(pressed.getAttribute('aria-pressed')).toBe('true');
    });
  });

  describe('input change', () => {
    it('should reset answers, results and completion when the exercise changes', async () => {
      await setup(GAP_FILL);
      await type(0, 'habe');
      await check();
      expect(completed).toBe(1);

      fixture.componentRef.setInput('exercise', { ...GAP_FILL, id: 'g2' });
      await fixture.whenStable();

      expect(el.querySelector<HTMLInputElement>('input')?.value).toBe('');
      expect(el.querySelector<HTMLInputElement>('input')?.disabled).toBe(false);
      expect(el.querySelector('.exercise-items__footer button')).not.toBeNull();

      await type(0, 'habe');
      await check();
      expect(completed).toBe(2);
    });
  });
});

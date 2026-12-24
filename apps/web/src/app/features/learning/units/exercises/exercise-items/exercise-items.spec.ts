import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { GapFillExercise, MultipleChoiceExercise, TransformExercise } from '@o-servus/shared';

import { AXE_PAGE_TIMEOUT, axeViolations } from '../../../../../../testing/axe';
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
    const groups = el.querySelectorAll('fieldset');
    groups[item].querySelectorAll('input')[option].click();
    await fixture.whenStable();
  }

  async function check() {
    el.querySelector<HTMLButtonElement>('.exercise-items__footer button')?.click();
    await fixture.whenStable();
  }

  const verdict = (i: number) =>
    el.querySelectorAll('.exercise-items__item')[i].querySelector('.exercise-items__verdict')?.className ?? '';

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

    it('should mark wrong items, not complete, and allow a retry', async () => {
      await setup(TRANSFORM);
      await type(0, 'ich bin gegangen');
      await type(1, 'er hat gegesst');
      await check();

      expect(completed).toBe(0);
      expect(verdict(0)).toContain('--correct');
      expect(verdict(1)).toContain('--incorrect');
      expect(el.querySelector('[aria-live="polite"]')?.textContent).toContain('1 / 2');

      await type(1, 'er hat gegessen');
      await check();
      expect(completed).toBe(1);
    });

    it('should call an empty answer missing, not wrong', async () => {
      await setup(GAP_FILL);
      await check();

      expect(completed).toBe(0);
      expect(verdict(0)).toContain('--empty');
      expect(el.querySelector('input')?.getAttribute('aria-invalid')).toBeNull();
    });

    it('should not judge a changed text before the next check', async () => {
      await setup(GAP_FILL);
      await type(0, 'hast');
      await check();
      await type(0, 'habt');

      expect(verdict(0)).toBe('');
      expect(el.querySelector('input')?.getAttribute('aria-invalid')).toBeNull();
    });

    it('should report every check, even with the same result', async () => {
      await setup(GAP_FILL);
      await type(0, 'hast');
      await check();
      const first = el.querySelector('.exercise-items__result .notice');
      await type(0, 'habt');
      await check();

      expect(el.querySelector('.exercise-items__result .notice')).not.toBeNull();
      expect(el.querySelector('.exercise-items__result .notice')).not.toBe(first);
    });

    it('should mark the sentence as German but not the hint', async () => {
      await setup(GAP_FILL);

      expect(el.querySelector('.exercise-items__hint')?.closest('[lang="de"]')).toBeNull();
      expect([...el.querySelectorAll('[lang="de"]')].map((node) => node.textContent)).toEqual(['Ich', '', 'Pizza.']);
    });

    it('should tie the verdict and the hint to the field', async () => {
      await setup(GAP_FILL);
      await type(0, 'hast');
      await check();

      const input = el.querySelector('input');
      const described = (input?.getAttribute('aria-describedby') ?? '')
        .split(' ')
        .map((id) => el.querySelector(`[id="${id}"]`)?.textContent?.trim());

      expect(input?.getAttribute('aria-invalid')).toBe('true');
      expect(described).toEqual(['(essen)', 'Not quite']);
    });
  });

  describe('multiple-choice', () => {
    it('should complete only when every item has its correctIndex selected', async () => {
      await setup(MULTIPLE_CHOICE);
      await choose(0, 0);
      await choose(1, 0);
      await check();

      expect(completed).toBe(0);
      expect(verdict(0)).toContain('--correct');
      expect(verdict(1)).toContain('--incorrect');

      await choose(1, 1);
      await check();
      expect(completed).toBe(1);
    });

    it('should call unanswered items missing and not complete', async () => {
      await setup(MULTIPLE_CHOICE);
      await check();

      expect(completed).toBe(0);
      expect(verdict(0)).toContain('--empty');
    });

    it('should not judge a new choice before the next check', async () => {
      await setup(MULTIPLE_CHOICE);
      await choose(1, 0);
      await check();
      expect(el.querySelectorAll('.choice--incorrect')).toHaveLength(1);

      await choose(1, 2);

      expect(el.querySelectorAll('.choice--incorrect')).toHaveLength(0);
      expect(verdict(1)).toBe('');
    });
  });

  describe('completion', () => {
    it('should emit completed exactly once and lock further checks', async () => {
      await setup(GAP_FILL);
      await type(0, 'habe');
      await check();
      await check();

      expect(completed).toBe(1);
      expect(el.querySelector('.exercise-items__footer button')).toBeNull();
      // The pressed button is gone, focus is on the message that replaced it.
      expect(document.activeElement?.className).toContain('notice--success');
    });

    it('should lock multiple-choice selection after completion', async () => {
      await setup(MULTIPLE_CHOICE);
      await choose(0, 0);
      await choose(1, 1);
      await check();
      await choose(0, 1);

      const inputs = [...el.querySelectorAll('input')];
      expect(inputs.every((input) => input.disabled)).toBe(true);
      expect(inputs[0].checked).toBe(true);
    });
  });

  it('should have no WCAG 2.2 AA violations axe can see, before and after a check', async () => {
    for (const exercise of [TRANSFORM, GAP_FILL, MULTIPLE_CHOICE]) {
      TestBed.resetTestingModule();
      await setup(exercise);
      expect(await axeViolations(el)).toEqual([]);
      await check();
      expect(await axeViolations(el)).toEqual([]);
    }
  }, AXE_PAGE_TIMEOUT);

  describe('input change', () => {
    it('should forget the last check when the exercise changes', async () => {
      await setup(GAP_FILL);
      await check();
      expect(el.querySelector('.exercise-items__result .notice')).not.toBeNull();

      fixture.componentRef.setInput('exercise', { ...GAP_FILL, id: 'g2' });
      await fixture.whenStable();

      expect(el.querySelector('.exercise-items__result .notice')).toBeNull();
      expect(verdict(0)).toBe('');
    });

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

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
  });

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

  it('should put the chosen article into the sentence', () => {
    choose('der');

    expect(host.querySelector('.demo-task__sentence')?.textContent).toBe('Ich fahre mit der Bus.');
  });
});

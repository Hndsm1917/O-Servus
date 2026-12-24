import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Aside } from './aside';

describe('Aside', () => {
  let fixture: ComponentFixture<Aside>;
  let host: HTMLElement;

  const menu = (): HTMLButtonElement => host.querySelector<HTMLButtonElement>('.aside__menu')!;
  const isOpen = (): boolean => host.querySelector('.aside__body--open') !== null;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    fixture = TestBed.createComponent(Aside);
    host = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('should open and close the menu of a narrow screen and say so', async () => {
    expect(menu().getAttribute('aria-expanded')).toBe('false');

    menu().click();
    await fixture.whenStable();

    expect(isOpen()).toBe(true);
    expect(menu().getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector(`#${menu().getAttribute('aria-controls')}`)).not.toBeNull();
  });

  it('should close on Esc and give focus back to the button', async () => {
    menu().click();
    await fixture.whenStable();

    const link = host.querySelector<HTMLElement>('.aside__link')!;
    link.focus();
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(menu());
  });

  it('should close after a link was chosen', async () => {
    menu().click();
    await fixture.whenStable();
    host.querySelector<HTMLElement>('.aside__link')!.click();
    await fixture.whenStable();

    expect(isOpen()).toBe(false);
  });
});

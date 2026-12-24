import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';

import { axeViolations } from '../../../../../testing/axe';
import { stubDialog } from '../../../../../testing/dialog';
import { Drawer } from './drawer';

describe('Drawer', () => {
  let fixture: ComponentFixture<Drawer>;
  let dialog: HTMLDialogElement;
  let closed: number;

  beforeEach(async () => {
    stubDialog();
    closed = 0;
    fixture = TestBed.createComponent(Drawer);
    fixture.componentRef.setInput('heading', 'die Straßenbahn');
    fixture.componentRef.setInput('headingLang', 'de');
    fixture.componentInstance.closed.subscribe(() => closed++);
    await fixture.whenStable();
    dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
  });

  it('should open as a modal named by its heading', async () => {
    const title = dialog.querySelector('h2');

    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(title?.getAttribute('lang')).toBe('de');
    expect(await axeViolations(dialog)).toEqual([]);
  });

  it('should report closing once, whichever way it was closed', () => {
    dialog.querySelector('button')?.click();

    expect(dialog.open).toBe(false);
    expect(closed).toBe(1);
  });

  it('should close on the backdrop but not on its own content', () => {
    dialog.querySelector('h2')?.click();
    expect(closed).toBe(0);

    dialog.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.click();
    expect(closed).toBe(1);
  });

  it('should stay open when a press inside is released over the backdrop', () => {
    dialog.querySelector('h2')?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.click();

    expect(closed).toBe(0);
    expect(dialog.open).toBe(true);
  });
});

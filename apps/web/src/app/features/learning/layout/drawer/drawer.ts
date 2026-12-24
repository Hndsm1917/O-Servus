import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  viewChild
} from '@angular/core';
import type { ElementRef } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';

/** Two drawers are never open at once, so one id is enough. */
const TITLE_ID = 'drawer-title';

/**
 * Details on the right of the page. A native modal <dialog>: the browser keeps
 * focus inside, closes on Esc and returns focus to the button that opened it.
 * Render it while there is something to show; it opens itself.
 */
@Component({
  selector: 'app-drawer',
  templateUrl: './drawer.html',
  styleUrl: './drawer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The mouse way out; the keyboard has Esc, which <dialog> handles itself.
  host: { '(mousedown)': 'onMouseDown($event)', '(click)': 'onClick($event)' }
})
export class Drawer {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly locale = inject(LocaleService);
  protected readonly titleId = TITLE_ID;

  private pressedOnBackdrop = false;

  readonly heading = input.required<string>();
  /** Set when the heading is not in the UI language. */
  readonly headingLang = input<string | null>(null);
  readonly eyebrow = input('');
  readonly eyebrowLang = input<string | null>(null);
  readonly closed = output<void>();

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /** Goes through the dialog, so that focus returns before the drawer is gone. */
  close(): void {
    this.dialog().nativeElement.close();
  }

  /** The panel fills the dialog, so only the backdrop reports the dialog itself. */
  protected onMouseDown(event: MouseEvent): void {
    this.pressedOnBackdrop = event.target === this.dialog().nativeElement;
  }

  /** Text selected in a field and released over the backdrop is not a way out. */
  protected onClick(event: MouseEvent): void {
    if (this.pressedOnBackdrop && event.target === this.dialog().nativeElement) this.close();
  }
}

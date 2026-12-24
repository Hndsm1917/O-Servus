import { afterNextRender, Directive, ElementRef, inject } from '@angular/core';

/**
 * Takes keyboard focus when the element appears. For a message that replaces
 * the button that was just pressed: without it focus falls back to the page.
 * Only for elements that appear in answer to an action, never on page load.
 */
@Directive({
  selector: '[appFocusOnRender]',
  host: { tabindex: '-1' }
})
export class FocusOnRender {
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => host.nativeElement.focus());
  }
}

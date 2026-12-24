import { Directive, input } from '@angular/core';

/**
 * Scrolls to an element by id on click.
 *
 * The obvious `<a href="#signup">` doesn't work here: with <base href="/"> it
 * means "/#signup", so from any other page it would leave for the landing. The
 * href stays on the element anyway, so the link still means something without
 * JavaScript and can be opened or copied like any other.
 *
 * Smoothness comes from `scroll-behavior` in the global reset, which the
 * reduced-motion block already turns off — so there is nothing to check here.
 */
@Directive({
  selector: 'a[appScrollTo]',
  host: { '(click)': 'onClick($event)' }
})
export class ScrollTo {
  readonly appScrollTo = input.required<string>();

  protected onClick(event: MouseEvent): void {
    // Leave modified clicks alone — they mean "open somewhere else".
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    const target = document.getElementById(this.appScrollTo());
    if (!target) return;

    event.preventDefault();

    // Focus first: the target carries tabindex="-1" so keyboard focus lands on
    // the section the visitor asked for, and focusing after the scroll would
    // abort the smooth scroll mid-flight instead.
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
}

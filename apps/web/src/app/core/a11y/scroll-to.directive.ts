import { Directive, inject, input } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Scrolls to an element by id on click.
 *
 * With <base href="/"> a plain `<a href="#signup">` means "/#signup" and would
 * reload the site. When the element is not on this page, the directive goes to
 * that address inside the app. The href stays on the link, so it can be opened
 * or copied like any other.
 *
 * Smoothness comes from `scroll-behavior` in the global reset, which the
 * reduced-motion block already turns off — so there is nothing to check here.
 */
@Directive({
  selector: 'a[appScrollTo]',
  host: { '(click)': 'onClick($event)' }
})
export class ScrollTo {
  private readonly router = inject(Router);

  readonly appScrollTo = input.required<string>();

  protected onClick(event: MouseEvent): void {
    // Leave modified clicks alone — they mean "open somewhere else".
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    const target = document.getElementById(this.appScrollTo());
    event.preventDefault();

    if (!target) {
      void this.router.navigate(['/'], { fragment: this.appScrollTo() });
      return;
    }

    // Focus first: the target carries tabindex="-1" so keyboard focus lands on
    // the section the visitor asked for, and focusing after the scroll would
    // abort the smooth scroll mid-flight instead.
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
}

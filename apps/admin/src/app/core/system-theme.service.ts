import { DestroyRef, inject, Injectable } from '@angular/core';

/** Follows the theme and contrast of the system. The admin has no switch and stores nothing. */
@Injectable({ providedIn: 'root' })
export class SystemTheme {
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    this.follow('(prefers-color-scheme: dark)', 'data-theme', 'dark', 'light');
    this.follow('(prefers-contrast: more)', 'data-contrast', 'high', null);
  }

  private follow(query: string, attribute: string, on: string, off: string | null): void {
    // jsdom (unit tests) has no matchMedia.
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(query);
    const apply = (): void => {
      const value = media.matches ? on : off;
      if (value) document.documentElement.setAttribute(attribute, value);
      else document.documentElement.removeAttribute(attribute);
    };
    apply();
    media.addEventListener('change', apply);
    this.destroyRef.onDestroy(() => media.removeEventListener('change', apply));
  }
}

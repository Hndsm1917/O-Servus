import { afterNextRender, computed, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { PageTitleStrategy } from '../layout/page-title.strategy';

/**
 * Does what a browser does on a real page load and a client-side route change
 * leaves out: moves focus from the pressed link to the new page and says its name.
 */
@Injectable({ providedIn: 'root' })
export class PageNavigation {
  private readonly injector = inject(Injector);
  private readonly title = inject(PageTitleStrategy).title;

  private readonly navigated = signal(false);
  private path: string | null = null;

  /** For the live region in the app shell. Silent on the first page. */
  readonly announcement = computed(() => (this.navigated() ? (this.title() ?? '') : ''));

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(({ urlAfterRedirects }) => this.onNavigated(urlAfterRedirects));
  }

  private onNavigated(url: string): void {
    const [path] = url.split(/[?#]/);
    const previous = this.path;
    this.path = path;

    // The first page is the browser's own business; a new
    // anchor or parameter, like the mode of a training session, is the same page.
    if (previous === null || previous === path) return;

    this.navigated.set(true);
    // An anchor in the new address gets the focus a moment later, from the router.
    // On the way back the router only restores the scroll position, so this one stays.
    afterNextRender(
      () => document.getElementById('main-content')?.focus({ preventScroll: true }),
      { injector: this.injector }
    );
  }
}

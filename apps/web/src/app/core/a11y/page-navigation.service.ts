import { afterNextRender, inject, Injectable, Injector, signal } from '@angular/core';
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

  private path: string | null = null;

  /** For the live region in the app shell. */
  readonly announcement = signal('');

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(({ urlAfterRedirects }) => this.onNavigated(urlAfterRedirects));
  }

  private onNavigated(url: string): void {
    const [path, fragment] = url.split('#');
    const previous = this.path;
    this.path = path;

    // The first page is the browser's own business; a new anchor is the same page.
    if (previous === null || previous === path) return;

    // Later, because the router names the page only after this event.
    afterNextRender(
      () => {
        this.announcement.set(this.title() ?? '');
        // With an anchor the router moves focus to that section itself.
        if (!fragment) document.getElementById('main-content')?.focus({ preventScroll: true });
      },
      { injector: this.injector }
    );
  }
}

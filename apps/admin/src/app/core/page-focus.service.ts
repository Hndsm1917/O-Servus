import { afterNextRender, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/** After a change of page: focus to the new one and its name in the live region. */
@Injectable({ providedIn: 'root' })
export class PageFocus {
  private readonly injector = inject(Injector);
  private readonly title = inject(Title);
  private readonly router = inject(Router);
  private path: string | null = null;

  /** Silent on the first page, which the browser announces itself. */
  readonly announcement = signal('');

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(({ urlAfterRedirects }) => this.onNavigated(urlAfterRedirects));
  }

  toMain(event: Event): void {
    // The base address would turn "#main-content" into another page.
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  private onNavigated(url: string): void {
    // Filters live in the query: changing one is not a change of page.
    const [path] = url.split(/[?#]/);
    const previous = this.path;
    this.path = path;
    // A new word gets its own address with the first save: replaced, so the page stays.
    // "Back" and "forward" carry `replaceUrl` as well, and they do change the page.
    const navigation = this.router.currentNavigation();
    const replaced = navigation?.trigger === 'imperative' && navigation.extras.replaceUrl;
    if (previous === null || previous === path || replaced) return;

    // Emptied first: two words in a row have the same title, and a live region
    // only speaks when its text changes. The router sets the title after this event.
    this.announcement.set('');
    afterNextRender(
      () => {
        this.announcement.set(this.title.getTitle());
        document.getElementById('main-content')?.focus({ preventScroll: true });
      },
      { injector: this.injector }
    );
  }
}

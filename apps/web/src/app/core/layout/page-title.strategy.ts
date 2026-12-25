import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { TitleStrategy } from '@angular/router';
import type { ActivatedRouteSnapshot, Params, RouterStateSnapshot } from '@angular/router';

import { LocaleService } from '../i18n/locale.service';
import type { Translations } from '../i18n/translations/types';

const SITE = 'Ö-Servus';

/** What a route may put into `title`, and the words it stands for. */
const PAGE_TITLES = new Map<string, (t: Translations, params: Params) => string>([
  ['today', (t) => t.today.title],
  ['lexicon', (t) => t.lexicon.title],
  ['trainer', (t) => t.trainerPage.title],
  ['playlists', (t) => t.playlistsPage.title],
  ['units', (t) => t.unitsPage.title],
  ['unit', (t, { day }) => `${t.unitsPage.dayPrefix} ${day}`],
  ['unit-missing', (t) => t.unitPage.notFound],
  ['profile', (t) => t.profilePage.title],
  ['roadmap', (t) => t.roadmapPage.title],
  ['style-guide', () => 'UI Kit'],
  ['imprint', () => 'Impressum'],
  ['privacy', () => 'Datenschutzerklärung'],
  ['not-found', (t) => t.notFoundPage.title]
]);

/**
 * Every page has its own title, in the language of the menus (WCAG 2.4.2). It
 * follows a language change without a new navigation. A route without a title,
 * like the landing, gets the title of the site.
 */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly documentTitle = inject(Title);
  private readonly locale = inject(LocaleService);
  private readonly page = signal<{ path: string; key: string | undefined; params: Params } | null>(null);

  readonly title = computed(() => {
    const page = this.page();
    if (!page) return null;

    const t = this.locale.t();
    const name = PAGE_TITLES.get(page.key ?? '');
    return name ? `${name(t, page.params)} · ${SITE}` : `${SITE}: ${t.landing.siteTitle}`;
  });

  constructor() {
    super();
    effect(() => {
      const title = this.title();
      if (title) this.documentTitle.setTitle(title);
    });
  }

  /** For a page that learns only from its content that the route promised too much. */
  rename(key: string): void {
    this.page.update((page) => page && { ...page, key });
  }

  override updateTitle(state: RouterStateSnapshot): void {
    let route: ActivatedRouteSnapshot = state.root;
    while (route.firstChild) route = route.firstChild;
    const [path] = state.url.split(/[?#]/);
    // A new anchor or parameter is the same page: a name it was given stays.
    if (this.page()?.path === path) return;

    this.page.set({ path, key: this.buildTitle(state), params: route.params });
  }
}

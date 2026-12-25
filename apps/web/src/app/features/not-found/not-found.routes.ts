import type { Route } from '@angular/router';

/** The last child of a layout: takes every address the routes before it did not. */
export const NOT_FOUND_ROUTE: Route = {
  path: '**',
  title: 'not-found',
  loadComponent: () => import('./not-found-page/not-found-page').then((m) => m.NotFoundPage)
};

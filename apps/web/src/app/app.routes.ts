import { Routes } from '@angular/router';

import { NOT_FOUND_ROUTE } from './features/not-found/not-found.routes';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./features/landing/landing.routes').then((m) => m.LANDING_ROUTES)
  },
  {
    path: 'learning',
    loadChildren: () =>
      import('./features/learning/learning.routes').then((m) => m.LEARNING_ROUTES)
  },
  {
    path: 'style-guide',
    title: 'style-guide',
    loadComponent: () => import('./features/style-guide/style-guide').then((m) => m.StyleGuide)
  },
  // Last: it takes every address that is left.
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/layout/landing-layout/landing-layout').then((m) => m.LandingLayout),
    children: [NOT_FOUND_ROUTE]
  }
];

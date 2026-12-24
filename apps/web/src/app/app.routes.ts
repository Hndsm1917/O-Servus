import { Routes } from '@angular/router';

/** The same as in index.html. A route without its own title would keep the previous page's. */
const SITE_TITLE = 'Ö-Servus: the German you hear in Austria';

export const routes: Routes = [
  {
    path: '',
    title: SITE_TITLE,
    loadChildren: () => import('./features/landing/landing.routes').then((m) => m.LANDING_ROUTES)
  },
  {
    path: 'learning',
    title: SITE_TITLE,
    loadChildren: () =>
      import('./features/learning/learning.routes').then((m) => m.LEARNING_ROUTES)
  },
  {
    path: 'style-guide',
    title: SITE_TITLE,
    loadComponent: () => import('./features/style-guide/style-guide').then((m) => m.StyleGuide)
  }
];

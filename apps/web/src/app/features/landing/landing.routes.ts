import { Routes } from '@angular/router';

const legalPage = () => import('../legal/legal-page/legal-page').then((m) => m.LegalPage);

export const LANDING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/landing-layout/landing-layout').then((m) => m.LandingLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./landing-page/landing-page').then((m) => m.LandingPage)
      },
      {
        path: 'impressum',
        title: 'imprint',
        loadComponent: legalPage,
        resolve: { document: () => import('../legal/imprint').then((m) => m.IMPRINT) }
      },
      {
        path: 'datenschutz',
        title: 'privacy',
        loadComponent: legalPage,
        resolve: { document: () => import('../legal/privacy').then((m) => m.PRIVACY) }
      }
    ]
  }
];

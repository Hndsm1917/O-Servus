import { Routes } from '@angular/router';

export const LEARNING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout/learning-layout/learning-layout').then((m) => m.LearningLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'lexicon' },
      // Старый адрес словаря остаётся рабочим: закладки и ссылки из юнитов
      // никуда не делись.
      { path: 'words', pathMatch: 'full', redirectTo: 'lexicon' },
      {
        path: 'lexicon',
        title: 'lexicon',
        loadComponent: () =>
          import('./lexicon/lexicon-page/lexicon-page').then((m) => m.LexiconPage)
      },
      {
        path: 'trainer',
        title: 'trainer',
        loadComponent: () =>
          import('./words/trainer-page/trainer-page').then((m) => m.TrainerPage)
      },
      {
        path: 'playlists',
        title: 'playlists',
        loadComponent: () =>
          import('./words/playlists-page/playlists-page').then((m) => m.PlaylistsPage)
      },
      {
        path: 'units',
        title: 'units',
        loadComponent: () => import('./units/units-page/units-page').then((m) => m.UnitsPage)
      },
      {
        path: 'units/:day',
        title: 'unit',
        loadComponent: () => import('./units/unit-page/unit-page').then((m) => m.UnitPage)
      },
      {
        path: 'profile',
        title: 'profile',
        loadComponent: () =>
          import('./profile/profile-page/profile-page').then((m) => m.ProfilePage)
      },
      {
        path: 'roadmap',
        title: 'roadmap',
        loadComponent: () =>
          import('./roadmap/roadmap-page/roadmap-page').then((m) => m.RoadmapPage)
      }
    ]
  }
];

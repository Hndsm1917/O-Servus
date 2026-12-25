import { Routes } from '@angular/router';

import { NOT_FOUND_ROUTE } from '../not-found/not-found.routes';

/**
 * Today says what to do now, Words holds the lexicon and the own lists, Course
 * the days and the roadmap. A training session has a screen of its own, without
 * the menu.
 */
export const LEARNING_ROUTES: Routes = [
  // Addresses from before the area was rearranged: bookmarks lead on.
  { path: 'lexicon', redirectTo: 'words' },
  { path: 'playlists', redirectTo: 'words/lists' },
  { path: 'trainer', redirectTo: '' },
  { path: 'units', pathMatch: 'full', redirectTo: 'course' },
  { path: 'units/:day', redirectTo: 'course/:day' },
  { path: 'roadmap', redirectTo: 'course/map' },
  {
    path: 'train/:kind/:id',
    title: 'trainer',
    loadComponent: () => import('./words/trainer-page/trainer-page').then((m) => m.TrainerPage)
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/learning-layout/learning-layout').then((m) => m.LearningLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'today',
        loadComponent: () => import('./today/today-page/today-page').then((m) => m.TodayPage)
      },
      {
        path: 'words',
        pathMatch: 'full',
        title: 'lexicon',
        loadComponent: () =>
          import('./lexicon/lexicon-page/lexicon-page').then((m) => m.LexiconPage)
      },
      {
        path: 'words/lists',
        title: 'playlists',
        loadComponent: () =>
          import('./words/playlists-page/playlists-page').then((m) => m.PlaylistsPage)
      },
      {
        path: 'course',
        pathMatch: 'full',
        title: 'units',
        loadComponent: () => import('./units/units-page/units-page').then((m) => m.UnitsPage)
      },
      {
        path: 'course/map',
        title: 'roadmap',
        loadComponent: () =>
          import('./roadmap/roadmap-page/roadmap-page').then((m) => m.RoadmapPage)
      },
      {
        path: 'course/:day',
        title: 'unit',
        loadComponent: () => import('./units/unit-page/unit-page').then((m) => m.UnitPage)
      },
      {
        path: 'profile',
        title: 'profile',
        loadComponent: () =>
          import('./profile/profile-page/profile-page').then((m) => m.ProfilePage)
      },
      NOT_FOUND_ROUTE
    ]
  }
];

import type { Routes } from '@angular/router';

import { TEXTS } from './core/texts';
import { keepUnsavedChanges } from './features/words/word-editor/keep-unsaved-changes.guard';

const title = (page: string): string => `${page} · ${TEXTS.shell.name}`;

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'words' },
  {
    path: 'words',
    title: title(TEXTS.list.title),
    loadComponent: () => import('./features/words/word-list/word-list').then((m) => m.WordList)
  },
  {
    // `new` instead of an id is a word that has not been saved yet.
    path: 'words/:id',
    title: title(TEXTS.editor.title),
    loadComponent: () => import('./features/words/word-editor/word-editor').then((m) => m.WordEditor),
    canDeactivate: [keepUnsavedChanges]
  },
  {
    path: 'publish',
    title: title(TEXTS.release.title),
    loadComponent: () => import('./features/releases/release-page/release-page').then((m) => m.ReleasePage)
  },
  { path: '**', redirectTo: 'words' }
];

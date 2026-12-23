import { Injectable } from '@angular/core';

import { persistedSignal, storageCodecs } from '../storage';

export type ThemeMode = 'light' | 'dark';
export type ContrastMode = 'normal' | 'high';

const THEME_STORAGE_KEY = 'o-servus-theme';
const CONTRAST_STORAGE_KEY = 'o-servus-contrast';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = persistedSignal<ThemeMode>(THEME_STORAGE_KEY, {
    fallback: this.matchesMedia('(prefers-color-scheme: dark)') ? 'dark' : 'light',
    ...storageCodecs.oneOf<ThemeMode>(['light', 'dark'])
  });
  readonly contrast = persistedSignal<ContrastMode>(CONTRAST_STORAGE_KEY, {
    fallback: this.matchesMedia('(prefers-contrast: more)') ? 'high' : 'normal',
    ...storageCodecs.oneOf<ContrastMode>(['normal', 'high'])
  });

  constructor() {
    this.applyTheme(this.theme());
    this.applyContrast(this.contrast());
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  setTheme(mode: ThemeMode): void {
    this.theme.set(mode);
    this.applyTheme(mode);
  }

  toggleContrast(): void {
    this.setContrast(this.contrast() === 'high' ? 'normal' : 'high');
  }

  setContrast(mode: ContrastMode): void {
    this.contrast.set(mode);
    this.applyContrast(mode);
  }

  private applyTheme(mode: ThemeMode): void {
    document.documentElement.setAttribute('data-theme', mode);
  }

  private applyContrast(mode: ContrastMode): void {
    if (mode === 'high') {
      document.documentElement.setAttribute('data-contrast', 'high');
    } else {
      document.documentElement.removeAttribute('data-contrast');
    }
  }

  // jsdom (unit tests) doesn't implement matchMedia — fall back to the default.
  private matchesMedia(query: string): boolean {
    return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
  }
}

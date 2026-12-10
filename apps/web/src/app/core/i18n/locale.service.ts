import { computed, Injectable, signal } from '@angular/core';

import { de } from './translations/de';
import { en } from './translations/en';
import type { PluralForms, Translations } from './translations/types';

export type Locale = 'en' | 'de';
export type { PluralForms };

const LOCALE_STORAGE_KEY = 'o-servus-locale';
const DICTIONARIES: Record<Locale, Translations> = { en, de };
const SUPPORTED_LOCALES: Locale[] = ['en', 'de'];

@Injectable({ providedIn: 'root' })
export class LocaleService {
  readonly locale = signal<Locale>(this.readStoredLocale());
  readonly t = computed(() => DICTIONARIES[this.locale()]);

  private readonly pluralRules = computed(() => new Intl.PluralRules(this.locale()));

  /**
   * Picks the right form for a count: Russian needs three ("1 слово",
   * "3 слова", "5 слов"), German and English two. Getting this wrong is
   * especially glaring in an app about grammar.
   */
  plural(count: number, forms: PluralForms): string {
    return forms[this.pluralRules().select(count)] ?? forms.other;
  }

  constructor() {
    this.applyLocale(this.locale());
  }

  setLocale(locale: Locale): void {
    this.locale.set(locale);
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    this.applyLocale(locale);
  }

  private applyLocale(locale: Locale): void {
    document.documentElement.setAttribute('lang', locale);
  }

  private readStoredLocale(): Locale {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (this.isSupportedLocale(stored)) return stored;

    const browserLocale =
      typeof navigator === 'object' ? navigator.language.slice(0, 2) : null;
    return this.isSupportedLocale(browserLocale) ? browserLocale : 'en';
  }

  private isSupportedLocale(value: string | null): value is Locale {
    return value !== null && (SUPPORTED_LOCALES as string[]).includes(value);
  }
}

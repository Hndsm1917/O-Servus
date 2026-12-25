import { computed, Injectable } from '@angular/core';

import { persistedSignal, storageCodecs } from '../storage';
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
  readonly locale = persistedSignal<Locale>(LOCALE_STORAGE_KEY, {
    fallback: this.browserLocale(),
    ...storageCodecs.oneOf(SUPPORTED_LOCALES)
  });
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

  /** "today", "tomorrow", "in 3 days" in the language of the menus. */
  inDays(days: number): string {
    return new Intl.RelativeTimeFormat(this.locale(), { numeric: 'auto' }).format(days, 'day');
  }

  constructor() {
    this.applyLocale(this.locale());
  }

  setLocale(locale: Locale): void {
    this.locale.set(locale);
    this.applyLocale(locale);
  }

  private applyLocale(locale: Locale): void {
    document.documentElement.setAttribute('lang', locale);
  }

  private browserLocale(): Locale {
    const browserLocale =
      typeof navigator === 'object' ? navigator.language.slice(0, 2) : null;
    return SUPPORTED_LOCALES.find((locale) => locale === browserLocale) ?? 'en';
  }
}

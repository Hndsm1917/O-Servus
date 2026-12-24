import { Directive } from '@angular/core';

/**
 * The language the course explains itself in: translations, theory, exercise
 * instructions, the roadmap. It is not the language of the menus. Change it here
 * when the course texts change.
 */
export const CONTENT_LANG = 'ru';

/**
 * Marks course text with its language, so a screen reader does not read it with
 * the voice of the menus (WCAG 3.1.2). German parts carry `lang="de"` themselves.
 */
@Directive({
  selector: '[appContentLang]',
  host: { lang: CONTENT_LANG }
})
export class ContentLang {}

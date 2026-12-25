---
name: new-component
description: Creates a new Angular component in the O-Servus style (TS, HTML, SCSS, spec). Use when a new component is needed in apps/web or apps/admin.
---

# New component

## 1. Choose the place

- Used by several features: `src/app/core/`
- Part of one feature: `src/app/features/<feature>/`
- The folder and the files have the name of the component in kebab-case: `word-card/word-card.ts`.

Look into `packages/styles/components/` and `/style-guide` first. A class like `.card` or `.notice` may already do the job.

## 2. Create the files

`word-card.ts`

```typescript
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Word } from '@o-servus/shared';

@Component({
  selector: 'app-word-card',
  templateUrl: './word-card.html',
  styleUrl: './word-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordCard {
  readonly word = input.required<Word>();
}
```

`word-card.html`

```html
<article class="word-card">
  <p class="word-card__term" lang="de">{{ word().term }}</p>
</article>
```

`word-card.scss`

```scss
.word-card {
  padding: var(--space-md);

  &__term {
    font-size: var(--fs-h3);
  }
}
```

`word-card.spec.ts`

```typescript
import { TestBed } from '@angular/core/testing';
import type { Word } from '@o-servus/shared';

import { axeViolations } from '../../../../testing/axe';
import { WordCard } from './word-card';

const WORD: Word = {
  id: 'w1', term: 'Tag', plural: 'die Tage', gender: 'der', article: 'der', partOfSpeech: 'Nomen',
  translation: 'day', example: null, exampleTranslation: null, unit: null, isAustrian: false
};

describe('WordCard', () => {
  it('shows the German word and marks it as German', async () => {
    const fixture = TestBed.createComponent(WordCard);
    fixture.componentRef.setInput('word', WORD);
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[lang="de"]')?.textContent).toBe('Tag');
    expect(await axeViolations(host)).toEqual([]);
  });
});
```

A test that only checks that the component exists is not enough.

## 3. Finish

- Texts of the site go into `core/i18n/translations/en.ts`, `de.ts` and `types.ts`; texts of the admin into `core/texts.ts`.
- Add the component to `imports` of its parent. A page also needs a lazy route with a `title` key.
- Run `pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test`.

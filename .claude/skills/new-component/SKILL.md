---
name: new-component
description: Создаёт новый standalone Angular компонент по стандарту O-Servus (TS + HTML + SCSS + spec)
---

# Навык: Создание нового компонента

## Когда использовать

Когда нужно создать новый Angular standalone компонент в проекте O-Servus.

## Шаги

### 1. Определи расположение

- Переиспользуемый UI → `src/app/core/`
- Фича-специфичный → `src/app/features/<feature>/`
- Имя в kebab-case: `word-card`, `exercise-runner`, `progress-bar`

### 2. Создай файлы

**`<name>.ts`**
```typescript
import { Component } from '@angular/core';

@Component({
  selector: 'os-<name>',
  templateUrl: './<name>.html',
  styleUrl: './<name>.scss',
  standalone: true,
  imports: [],
})
export class <NamePascalCase>Component {
  // signals-based state here
}
```

**`<name>.html`** — шаблон с BEM-классами:
```html
<div class="<name>">
  <!-- content -->
</div>
```

**`<name>.scss`** — строго BEM:
```scss
.{name} {
  // block styles

  &__element {
    // element styles
  }

  &--modifier {
    // modifier styles
  }
}
```

**`<name>.spec.ts`**:
```typescript
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { <NamePascalCase>Component } from './<name>';

describe('<NamePascalCase>Component', () => {
  let component: <NamePascalCase>Component;
  let fixture: ComponentFixture<<NamePascalCase>Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [<NamePascalCase>Component],
    }).compileComponents();

    fixture = TestBed.createComponent(<NamePascalCase>Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
```

### 3. Зарегистрируй в родительском компоненте

Добавь в `imports: []` родительского компонента.

### 4. Проверь

```bash
pnpm lint && pnpm lint:styles && pnpm test
```

### 5. Обнови progress.md

Запиши созданный компонент и его путь.

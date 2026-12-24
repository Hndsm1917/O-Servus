import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

let nextId = 0;

const clean = (text: string): string => text.replace(/[\p{Cc}\p{Cs}]+/gu, ' ');

/** One line of text with its label, hint and error, wired up for screen readers. */
@Component({
  selector: 'app-text-field',
  templateUrl: './text-field.html',
  styleUrl: './text-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TextField {
  protected readonly id = `text-field-${nextId++}`;

  readonly label = input.required<string>();
  readonly value = model.required<string>();
  /** Language of what is typed, not of the label. */
  readonly textLang = input<'de' | null>(null);
  readonly labelLang = input<'de' | null>(null);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly disabled = input(false);
  readonly type = input<'text' | 'url'>('text');
  /** The limit of the API (admin.schemas.ts). */
  readonly maxLength = input(120);

  /** Cells copied from a spreadsheet bring tabs, which nobody sees and the API refuses. */
  protected onInput(control: HTMLInputElement): void {
    const text = clean(control.value);
    if (text !== control.value) {
      // Writing the value moves the cursor to the end. An address has no cursor to ask for.
      const cursor = control.selectionStart;
      const before = clean(control.value.slice(0, cursor ?? 0)).length;
      control.value = text;
      if (cursor !== null) control.setSelectionRange(before, before);
    }
    this.value.set(text);
  }
}

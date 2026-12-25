import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';

export interface SelectOption {
  value: string;
  label: string;
}

let nextId = 0;

/** A native select with its label and error. An empty string means "nothing chosen". */
@Component({
  selector: 'app-select-field',
  templateUrl: './select-field.html',
  styleUrl: './select-field.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SelectField {
  protected readonly id = `select-field-${nextId++}`;

  readonly label = input.required<string>();
  readonly value = model.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  /** Text of the empty option; without it something is always chosen. */
  readonly empty = input<string | null>(null);
  readonly error = input<string | null>(null);
}

import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** One entry of the UI kit: heading, when to use it, then the examples. */
@Component({
  selector: 'app-kit-section',
  templateUrl: './kit-section.html',
  styleUrl: './kit-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KitSection {
  readonly heading = input.required<string>();
  readonly lead = input<string>();
}

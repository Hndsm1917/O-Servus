import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type PictureName =
  | 'apricot'
  | 'bag'
  | 'calendar'
  | 'potato'
  | 'roll'
  | 'snack'
  | 'tomato'
  | 'tram';

/**
 * A small flat drawing, so that a word can be understood without translation.
 * With a `label` it is an image with that name; without one the text next to it
 * already says the same, and assistive tech skips the drawing.
 */
@Component({
  selector: 'app-picture',
  templateUrl: './picture.html',
  styleUrl: './picture.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"'
  }
})
export class Picture {
  readonly name = input.required<PictureName>();
  readonly label = input('');
}

import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Three Alpine ridges along the bottom of the sign-up stage, drawn as inline
 * SVG. Still on purpose: the page has one movement, the stage that widens.
 */
@Component({
  selector: 'app-landing-ridges',
  templateUrl: './landing-ridges.html',
  styleUrl: './landing-ridges.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' }
})
export class LandingRidges {}

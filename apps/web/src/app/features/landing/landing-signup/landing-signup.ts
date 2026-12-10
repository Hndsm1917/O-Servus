import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingRidges } from '../landing-ridges/landing-ridges';
import { SignupForm } from '../signup-form/signup-form';

/**
 * The closing section. It carries the same Alpine backdrop as the hero so the
 * page ends where it began, and the form sits on glass rather than on the page
 * surface — the one place a visitor is asked to do something should not look
 * like the rest of the page.
 */
@Component({
  selector: 'app-landing-signup',
  imports: [SignupForm, LandingRidges],
  templateUrl: './landing-signup.html',
  styleUrl: './landing-signup.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'landing-signup', id: 'signup', tabindex: '-1' }
})
export class LandingSignup {
  protected readonly locale = inject(LocaleService);
}

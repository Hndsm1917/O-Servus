import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { LandingRidges } from '../landing-ridges/landing-ridges';
import { SignupForm } from '../signup-form/signup-form';

/** The closing stage: what early sign-up gives on the left, the form on the right. */
@Component({
  selector: 'app-landing-signup',
  imports: [SignupForm, LandingRidges],
  templateUrl: './landing-signup.html',
  styleUrl: './landing-signup.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { id: 'signup', tabindex: '-1' }
})
export class LandingSignup {
  protected readonly locale = inject(LocaleService);
}

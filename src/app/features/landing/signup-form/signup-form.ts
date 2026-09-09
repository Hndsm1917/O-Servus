import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { isPlausibleEmail } from '../models/signup.model';
import { SignupsService } from '../signups.service';

type FieldError = 'name' | 'email' | 'emailFormat' | null;

@Component({
  selector: 'app-signup-form',
  templateUrl: './signup-form.html',
  styleUrl: './signup-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SignupForm {
  private readonly signups = inject(SignupsService);

  protected readonly locale = inject(LocaleService);

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly message = signal('');

  protected readonly nameError = signal<FieldError>(null);
  protected readonly emailError = signal<FieldError>(null);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);

  protected async submit(): Promise<void> {
    if (this.submitting()) return;

    const nameOk = this.name().trim().length > 0;
    const emailValue = this.email().trim();

    this.nameError.set(nameOk ? null : 'name');
    this.emailError.set(
      emailValue.length === 0 ? 'email' : isPlausibleEmail(emailValue) ? null : 'emailFormat'
    );

    if (!nameOk || this.emailError() !== null) return;

    this.submitting.set(true);

    // A failed POST still leaves the sign-up stored locally, so the visitor is
    // told they're on the list either way rather than being asked to retype it.
    await this.signups.submit(
      { name: this.name(), email: emailValue, message: this.message() },
      this.locale.locale()
    );

    this.submitting.set(false);
    this.submitted.set(true);
  }

  protected reset(): void {
    this.name.set('');
    this.email.set('');
    this.message.set('');
    this.nameError.set(null);
    this.emailError.set(null);
    this.submitted.set(false);
  }

  /** Clears a field's error as soon as the visitor starts fixing it. */
  protected setName(value: string): void {
    this.name.set(value);
    if (this.nameError()) this.nameError.set(null);
  }

  protected setEmail(value: string): void {
    this.email.set(value);
    if (this.emailError()) this.emailError.set(null);
  }
}

import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  Injector,
  signal,
  viewChild
} from '@angular/core';
import type { ElementRef, Signal } from '@angular/core';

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
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  private readonly nameInput = viewChild<ElementRef<HTMLElement>>('nameInput');
  private readonly emailInput = viewChild<ElementRef<HTMLElement>>('emailInput');
  private readonly doneTitle = viewChild<ElementRef<HTMLElement>>('doneTitle');

  protected readonly locale = inject(LocaleService);

  protected readonly name = signal('');
  protected readonly email = signal('');
  protected readonly message = signal('');

  protected readonly nameError = signal<FieldError>(null);
  protected readonly emailError = signal<FieldError>(null);
  protected readonly submitting = signal(false);
  protected readonly submitted = signal(false);
  /** The request did not go through; cleared by the next try, so it is announced again. */
  protected readonly failed = signal(false);

  /** Without an endpoint nothing leaves the browser, and the form has to say so. */
  protected readonly connected = this.signups.hasRemoteEndpoint;

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    this.failed.set(false);

    const nameOk = this.name().trim().length > 0;
    const emailValue = this.email().trim();

    this.nameError.set(nameOk ? null : 'name');
    this.emailError.set(
      emailValue.length === 0 ? 'email' : isPlausibleEmail(emailValue) ? null : 'emailFormat'
    );

    if (!nameOk || this.emailError() !== null) {
      this.focusAfterRender(nameOk ? this.emailInput : this.nameInput);
      return;
    }

    this.submitting.set(true);

    const result = await this.signups.submit(
      { name: this.name(), email: emailValue, message: this.message() },
      this.locale.locale()
    );

    // The visitor may have left the page while the request was running.
    if (this.destroyRef.destroyed) return;

    this.submitting.set(false);

    // The fields keep what was typed: one more press is all it takes.
    if (result === 'failed') {
      this.failed.set(true);
      return;
    }

    this.submitted.set(true);
    this.focusAfterRender(this.doneTitle);
  }

  protected reset(): void {
    this.name.set('');
    this.email.set('');
    this.message.set('');
    this.nameError.set(null);
    this.emailError.set(null);
    this.submitted.set(false);
    this.focusAfterRender(this.nameInput);
  }

  /** The form and the thank-you replace each other, which would drop keyboard focus. */
  private focusAfterRender(target: Signal<ElementRef<HTMLElement> | undefined>): void {
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this.injector });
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

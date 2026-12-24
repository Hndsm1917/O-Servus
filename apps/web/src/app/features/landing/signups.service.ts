import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { persistedSignal } from '../../core/storage';
import {
  emptySignupsDocument,
  type Signup,
  type SignupDraft,
  type SignupsDocument
} from './models/signup.model';

const STORAGE_KEY = 'o-servus-signups';

export type SubmitResult = 'stored-locally' | 'sent' | 'failed';

/**
 * Collects landing sign-ups.
 *
 * There is no backend yet, so by default a submission is kept in this browser
 * and nothing leaves the device — the form is complete and the storage is
 * real, but the list only exists on the machine that filled it in. Point
 * `environment.signupsEndpoint` at an endpoint (a form service or our own API)
 * and `submit` starts POSTing instead; that one line is the whole seam.
 */
@Injectable({ providedIn: 'root' })
export class SignupsService {
  private readonly http = inject(HttpClient);
  private readonly doc = persistedSignal<SignupsDocument>(STORAGE_KEY, {
    fallback: emptySignupsDocument(),
    parse: (raw) => {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === 'object' &&
        parsed !== null &&
        (parsed as SignupsDocument).version === 1 &&
        Array.isArray((parsed as SignupsDocument).signups)
        ? (parsed as SignupsDocument)
        : undefined;
    },
    serialize: (doc) => JSON.stringify(doc)
  });

  readonly signups = computed(() => this.doc().signups);
  readonly hasRemoteEndpoint = environment.signupsEndpoint.length > 0;

  async submit(draft: SignupDraft, locale: string): Promise<SubmitResult> {
    const signup: Signup = {
      id: `signup-${crypto.randomUUID()}`,
      name: draft.name.trim(),
      email: draft.email.trim(),
      message: draft.message.trim(),
      createdAt: new Date().toISOString(),
      locale
    };

    // Store first either way: a failed request must never lose what someone
    // just typed, and a local copy is the only record while there's no API.
    // A failed write is swallowed by the storage helper: the in-memory copy stays.
    // Trying again after a failure replaces the entry instead of adding a second one.
    const others = this.doc().signups.filter(({ email }) => email !== signup.email);
    this.doc.set({ ...this.doc(), signups: [...others, signup] });

    if (!this.hasRemoteEndpoint) return 'stored-locally';

    try {
      await firstValueFrom(this.http.post(environment.signupsEndpoint, signup));
      return 'sent';
    } catch {
      return 'failed';
    }
  }

  /** Everything collected so far, as the JSON an import would expect. */
  exportJson(): string {
    return JSON.stringify(this.doc(), null, 2);
  }

}

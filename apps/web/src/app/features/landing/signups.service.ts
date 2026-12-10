import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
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
  private readonly doc = signal<SignupsDocument>(this.read());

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
    this.persist({ ...this.doc(), signups: [...this.doc().signups, signup] });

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

  private persist(doc: SignupsDocument): void {
    this.doc.set(doc);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // Private mode or a full quota — keep it in memory for this session
      // rather than dropping the submission on the floor.
    }
  }

  private read(): SignupsDocument {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptySignupsDocument();

      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === 'object' &&
        parsed !== null &&
        (parsed as SignupsDocument).version === 1 &&
        Array.isArray((parsed as SignupsDocument).signups)
      ) {
        return parsed as SignupsDocument;
      }

      return emptySignupsDocument();
    } catch {
      return emptySignupsDocument();
    }
  }
}

import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import { persistedSignal } from '../../core/storage';
import {
  emptySignupsDocument,
  type Signup,
  type SignupDraft,
  type SignupsDocument
} from './models/signup.model';

const STORAGE_KEY = 'o-servus-signups';
/** A silent server must end in "try again", not in a button that does nothing. */
const SEND_TIMEOUT_MS = 10_000;

export type SubmitResult = 'stored-locally' | 'sent' | 'failed';

const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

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
    const name = draft.name.trim();
    const email = draft.email.trim();
    const entries = this.doc().signups;

    // The same person again (another try after a failure, or a second visit)
    // updates their entry and keeps its first date. Two people may share an
    // address, so the name counts too.
    const known = entries.find((entry) => same(entry.email, email) && same(entry.name, name));
    const signup: Signup = {
      id: known?.id ?? `signup-${crypto.randomUUID()}`,
      name,
      email,
      message: draft.message.trim(),
      createdAt: known?.createdAt ?? new Date().toISOString(),
      locale
    };

    // Store first either way: a failed request must never lose what someone
    // just typed, and a local copy is the only record while there's no API.
    // A failed write is swallowed by the storage helper: the in-memory copy stays.
    const others = entries.filter((entry) => entry !== known);
    this.doc.set({ ...this.doc(), signups: [...others, signup] });

    if (!this.hasRemoteEndpoint) return 'stored-locally';

    try {
      await firstValueFrom(
        this.http.post(environment.signupsEndpoint, signup).pipe(timeout(SEND_TIMEOUT_MS))
      );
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

import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { AdminLexeme, ContentRelease, LexemeDraft, LexemeIssue, ReleasePreview } from '@o-servus/shared';
import { firstValueFrom } from 'rxjs';

const BASE = '/api/admin';

/** What the page can tell the editor: somebody was faster, the word is gone, or anything else. */
export type Reason = 'conflict' | 'gone' | 'disabled' | 'foreign' | 'refused' | 'empty' | 'offline' | 'unknown';

export interface Failure {
  reason: Reason;
  /** What the API itself says, where that helps: the field it refused, or a command to run. */
  detail: string | null;
}

export function failureOf(error: unknown): Failure {
  const reason = reasonOf(error);
  return { reason, detail: ['refused', 'offline', 'unknown'].includes(reason) ? detailOf(error) : null };
}

/** What keeps a word from being ready, when that is why the API refused; null for any other error. */
export function issuesIn(error: unknown): LexemeIssue[] | null {
  const issues: unknown = error instanceof HttpErrorResponse && error.status === 422 ? error.error?.issues : null;
  return Array.isArray(issues) ? issues : null;
}

function detailOf(error: unknown): string | null {
  // Without the API the proxy answers with a page of its own, which has no message.
  const message: unknown = error instanceof HttpErrorResponse ? error.error?.message : null;
  if (Array.isArray(message)) return message.join(' · ');
  return typeof message === 'string' ? message : null;
}

function reasonOf(error: unknown): Reason {
  if (!(error instanceof HttpErrorResponse)) return 'unknown';
  switch (error.status) {
    case 409:
      return 'conflict';
    // "Cannot GET /api/admin/…" is Nest without such a route: the admin is switched off there.
    case 404:
      return detailOf(error)?.startsWith('Cannot ') ? 'disabled' : 'gone';
    // The API answers only the address of the admin (admin-access.guard.ts).
    case 403:
      return 'foreign';
    case 400:
    case 422:
      return 'refused';
    case 503:
      return detailOf(error)?.startsWith('Content not loaded') ? 'empty' : 'offline';
    // Without the API the proxy answers itself: 500 or 504 depending on its version. It has no message.
    case 500:
      return detailOf(error) ? 'unknown' : 'offline';
    case 0:
    case 502:
    case 504:
      return 'offline';
    default:
      return 'unknown';
  }
}

@Injectable({ providedIn: 'root' })
export class AdminApi {
  private readonly http = inject(HttpClient);

  words(): Promise<AdminLexeme[]> {
    return firstValueFrom(this.http.get<AdminLexeme[]>(`${BASE}/lexemes`));
  }

  word(id: string): Promise<AdminLexeme> {
    return firstValueFrom(this.http.get<AdminLexeme>(this.wordUrl(id)));
  }

  create(content: LexemeDraft): Promise<AdminLexeme> {
    return firstValueFrom(this.http.post<AdminLexeme>(`${BASE}/lexemes`, { content }));
  }

  /** `version` is the one that was read, so a save from another tab is not overwritten. */
  saveDraft(id: string, version: number, content: LexemeDraft): Promise<AdminLexeme> {
    return firstValueFrom(this.http.put<AdminLexeme>(`${this.wordUrl(id)}/draft`, { version, content }));
  }

  discardDraft(id: string, version: number): Promise<void> {
    return firstValueFrom(this.http.delete<void>(`${this.wordUrl(id)}/draft`, { params: { version } }));
  }

  markReady(id: string, version: number): Promise<AdminLexeme> {
    return firstValueFrom(this.http.post<AdminLexeme>(`${this.wordUrl(id)}/ready`, { version }));
  }

  releases(): Promise<ContentRelease[]> {
    return firstValueFrom(this.http.get<ContentRelease[]>(`${BASE}/releases`));
  }

  preview(): Promise<ReleasePreview> {
    return firstValueFrom(this.http.get<ReleasePreview>(`${BASE}/releases/preview`));
  }

  publish(note: string): Promise<ContentRelease> {
    return firstValueFrom(this.http.post<ContentRelease>(`${BASE}/releases`, { note }));
  }

  private wordUrl(id: string): string {
    return `${BASE}/lexemes/${encodeURIComponent(id)}`;
  }
}

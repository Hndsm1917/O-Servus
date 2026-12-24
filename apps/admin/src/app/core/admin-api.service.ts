import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { AdminLexeme, ContentRelease, LexemeDraft, ReleasePreview } from '@o-servus/shared';
import { firstValueFrom } from 'rxjs';

const BASE = '/api/admin';

/** What the page can tell the editor: somebody was faster, the word is gone, or anything else. */
export type Failure = 'conflict' | 'gone' | 'refused' | 'offline' | 'unknown';

export function failureOf(error: unknown): Failure {
  if (!(error instanceof HttpErrorResponse)) return 'unknown';
  switch (error.status) {
    case 409:
      return 'conflict';
    case 404:
      return 'gone';
    case 400:
    case 422:
      return 'refused';
    // Without the API the proxy answers itself: 500 or 504 depending on its version.
    case 0:
    case 500:
    case 502:
    case 503:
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
  saveDraft(id: string, version: number | null, content: LexemeDraft): Promise<AdminLexeme> {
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

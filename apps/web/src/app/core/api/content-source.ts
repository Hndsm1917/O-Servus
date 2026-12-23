import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { catchError, type Observable, throwError, timeout, TimeoutError } from 'rxjs';

import { environment } from '../../../environments/environment';

/** Base URL of the content API; empty string means "static files only". */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl
});

/** How long an API request may take before the static snapshot is used instead. */
export const API_TIMEOUT_MS = 8000;

/** One content resource: where it lives on the API and as a static snapshot. */
export interface ContentResource {
  /** Path under the API base, without a leading slash (e.g. `units`). */
  readonly apiPath: string;
  /** Path of the static snapshot relative to the app (e.g. `data/units.json`). */
  readonly staticPath: string;
  readonly params?: Record<string, string>;
}

/**
 * Reads content from the API when `apiBaseUrl` is configured and from the
 * static files in public/data otherwise. If the API is unreachable (status 0)
 * answers 5xx or times out, it falls back once to the static snapshot; 4xx errors,
 * including 404, pass through unchanged.
 */
@Injectable({ providedIn: 'root' })
export class ContentSource {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL).replace(/\/+$/, '');
  private warned = false;

  get<T>(resource: ContentResource): Observable<T> {
    const { apiPath, staticPath, params } = resource;
    if (!this.baseUrl) {
      return this.http.get<T>(staticPath, { params });
    }
    return this.http.get<T>(`${this.baseUrl}/${apiPath}`, { params }).pipe(
      timeout(API_TIMEOUT_MS),
      catchError((error: unknown) => {
        if (!shouldFallBack(error)) {
          return throwError(() => error);
        }
        this.warnOnce(apiPath);
        return this.http.get<T>(staticPath, { params });
      })
    );
  }

  private warnOnce(apiPath: string): void {
    if (this.warned) return;
    this.warned = true;
    console.warn(`Content API unavailable for "${apiPath}", falling back to static files.`);
  }
}

function shouldFallBack(error: unknown): boolean {
  if (error instanceof TimeoutError) return true;
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);
}

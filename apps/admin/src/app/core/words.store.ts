import { inject, Injectable, signal } from '@angular/core';
import type { AdminLexeme } from '@o-servus/shared';

import { AdminApi, type Failure, failureOf } from './admin-api.service';

/** All words with their drafts. The list shows them, the editor looks up duplicates and the next word. */
@Injectable({ providedIn: 'root' })
export class WordsStore {
  private readonly api = inject(AdminApi);

  readonly words = signal<AdminLexeme[] | null>(null);
  readonly failure = signal<Failure | null>(null);

  /** What is already there stays on the screen until the answer comes. */
  async load(): Promise<void> {
    try {
      this.words.set(await this.api.words());
      this.failure.set(null);
    } catch (error) {
      this.failure.set(failureOf(error));
    }
  }

  /** After a change of one word, without asking for all of them again. */
  replace(word: AdminLexeme): void {
    this.words.update((words) => {
      if (!words) return words;
      return words.some(({ id }) => id === word.id)
        ? words.map((other) => (other.id === word.id ? word : other))
        : [...words, word];
    });
  }

  remove(id: string): void {
    this.words.update((words) => words?.filter((word) => word.id !== id) ?? null);
  }
}

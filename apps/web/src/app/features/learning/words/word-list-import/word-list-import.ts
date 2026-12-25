import { ChangeDetectionStrategy, Component, computed, inject, output, signal, viewChild } from '@angular/core';

import { LocaleService } from '../../../../core/i18n/locale.service';
import { Drawer } from '../../layout/drawer/drawer';
import { PlaylistsService } from '../playlists.service';
import { type FileError, MAX_FILE_BYTES, readWordList, type WordListFile } from '../word-list-file';

const PREVIEW = 8;

export interface LoadedList {
  title: string;
  count: number;
}

/**
 * Makes a new word list out of a file: choose, look at what was understood, add.
 * The file is read in the browser and goes nowhere else.
 */
@Component({
  selector: 'app-word-list-import',
  imports: [Drawer],
  templateUrl: './word-list-import.html',
  styleUrl: './word-list-import.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WordListImport {
  private readonly playlists = inject(PlaylistsService);
  private readonly drawer = viewChild.required(Drawer);

  protected readonly locale = inject(LocaleService);

  readonly loaded = output<LoadedList>();
  readonly closed = output<void>();

  protected readonly fileName = signal('');
  protected readonly title = signal('');
  protected readonly list = signal<WordListFile | null>(null);
  protected readonly failure = signal<FileError | null>(null);
  protected readonly noRoom = signal(false);

  protected readonly preview = computed(() => this.list()?.words.slice(0, PREVIEW) ?? []);
  /** A row can have two remarks. */
  protected readonly rowsToCheck = computed(() => new Set(this.list()?.problems.map(({ row }) => row)).size);
  /** Only a long one scrolls by itself: in a short one nobody expects more below its end. */
  protected readonly longReport = computed(() => (this.list()?.problems.length ?? 0) > 8);
  protected readonly doubtful = computed(() => {
    const list = this.list();
    return !list?.words.length || !list.named || list.guessedEncoding || list.problems.length > 0;
  });
  protected readonly more = computed(() => (this.list()?.words.length ?? 0) - this.preview().length);

  /** The file chosen last; an earlier one may take longer to read. */
  private current: File | null = null;

  protected async choose(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) return;
    this.current = file;

    const result = await read(file);
    // Emptied, so that the same file can be chosen again after it was corrected.
    input.value = '';
    if (this.current !== file) return;

    this.noRoom.set(false);
    this.fileName.set(file.name);
    if ('error' in result) {
      this.list.set(null);
      this.failure.set(result);
      return;
    }
    this.failure.set(null);
    this.list.set(result);
    this.title.set(file.name.replace(/\.[^.]+$/, ''));
  }

  protected add(): void {
    const words = this.list()?.words ?? [];
    if (words.length === 0) return;

    const title = this.title().trim() || this.locale.t().playlistEditor.newPlaylistName;
    if (!this.playlists.addList(title, words)) {
      this.noRoom.set(true);
      return;
    }
    this.loaded.emit({ title, count: words.length });
    this.drawer().close();
  }
}

async function read(file: File): Promise<WordListFile | FileError> {
  // Asked first: a film chosen by mistake is not worth the memory.
  if (file.size > MAX_FILE_BYTES) return { error: 'too-big' };
  try {
    return readWordList(await file.arrayBuffer());
  } catch {
    return { error: 'unreadable' };
  }
}

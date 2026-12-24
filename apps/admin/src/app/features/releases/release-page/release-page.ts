import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type ContentRelease, displayHeadword, type ReleasePreview } from '@o-servus/shared';

import { AdminApi, type Failure, failureOf } from '../../../core/admin-api.service';
import { TextField } from '../../../core/text-field/text-field';
import { TEXTS } from '../../../core/texts';
import { describeUnit, describeWord } from '../describe-change';

const DATE = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** All that a release would do. The number of drafts is only a remark. */
const listOf = (preview: ReleasePreview | null): string =>
  JSON.stringify([preview?.lexemes, preview?.units, preview?.blocked]);

@Component({
  selector: 'app-release-page',
  imports: [RouterLink, TextField],
  templateUrl: './release-page.html',
  styleUrl: './release-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReleasePage {
  private readonly api = inject(AdminApi);

  protected readonly texts = TEXTS;
  protected readonly title = displayHeadword;

  protected readonly preview = signal<ReleasePreview | null>(null);
  protected readonly releases = signal<ContentRelease[]>([]);
  protected readonly failure = signal<Failure | null>(null);
  protected readonly note = signal('');
  /** The list was no longer true when "Publish" was pressed. */
  protected readonly outdated = signal(false);
  /** The release that has just been published. */
  protected readonly done = signal<ContentRelease | null>(null);
  private busy = false;

  protected readonly changedWords = computed(() =>
    (this.preview()?.lexemes.changed ?? []).map((change) => ({
      id: change.after.id,
      title: displayHeadword(change.after),
      fields: describeWord(change)
    }))
  );
  protected readonly changedUnits = computed(() =>
    (this.preview()?.units.changed ?? []).map((change) => ({
      id: change.after.id,
      title: change.after.title,
      fields: describeUnit(change)
    }))
  );
  protected readonly nothing = computed(() => {
    const preview = this.preview();
    if (!preview) return false;
    return [preview.lexemes, preview.units].every(
      ({ added, changed, removed }) => added.length + changed.length + removed.length === 0
    );
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    try {
      const [preview, releases] = await Promise.all([this.api.preview(), this.api.releases()]);
      this.preview.set(preview);
      this.releases.set(releases);
      this.failure.set(null);
    } catch (error) {
      this.failure.set(failureOf(error));
    }
  }

  protected async publish(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.done.set(null);
    this.failure.set(null);
    this.outdated.set(false);
    try {
      // A release takes every word that is ready, and there is no way back yet: publish
      // only what this page shows, not what another tab has added in the meantime.
      const current = await this.api.preview();
      if (listOf(current) !== listOf(this.preview())) {
        await this.load();
        this.outdated.set(true);
        return;
      }
      this.done.set(await this.api.publish(this.note().trim()));
      this.note.set('');
      await this.load();
    } catch (error) {
      const failure = failureOf(error);
      // The page was out of date: show what is true now, then say why.
      if (failure.reason === 'conflict' || failure.reason === 'refused') await this.load();
      this.failure.set(failure);
    } finally {
      this.busy = false;
    }
  }

  protected date(iso: string): string {
    return DATE.format(new Date(iso));
  }
}

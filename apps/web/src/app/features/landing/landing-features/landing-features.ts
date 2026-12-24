import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';

/** One line of a product shot: German on the left, its value on the right. */
interface ShotRow {
  term: string;
  value?: string;
  done?: boolean;
}

/** What the product shows, in the order of `landing.features.items`. German content, not UI text. */
const SHOTS: ShotRow[][] = [
  [
    { term: 'Artikel', value: 'das Sackerl' },
    { term: 'Plural', value: 'die Sackerl' }
  ],
  [
    { term: 'Tag 10: Dativ', done: true },
    { term: 'Tag 11: Präpositionen mit Dativ' }
  ],
  [
    { term: 'A1', done: true },
    { term: 'A2' },
    { term: 'B1' },
    { term: 'B2' },
    { term: 'C1' }
  ],
  [
    { term: 'die Haltestelle' },
    { term: 'der Fahrschein' }
  ]
];

/**
 * The four features, each with a small still of the product next to the claim.
 * The stills carry the learning surface, so they look like the real thing; they
 * are hidden from assistive tech because the text already says what they show.
 */
@Component({
  selector: 'app-landing-features',
  templateUrl: './landing-features.html',
  styleUrl: './landing-features.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LandingFeatures {
  protected readonly locale = inject(LocaleService);

  protected readonly features = computed(() =>
    this.locale.t().landing.features.items.map((item, index) => ({
      ...item,
      shot: SHOTS[index] ?? [],
      isPath: index === 2
    }))
  );
}

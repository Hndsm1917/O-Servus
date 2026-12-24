import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { LocaleService } from '../../../core/i18n/locale.service';
import { KitSection } from '../kit-section/kit-section';
import type { Surface } from '../surface';

interface RolePair {
  text: string;
  background: string;
}

const steps = (name: string, values: number[]): string[] => values.map((step) => `--color-${name}-${step}`);

const SHARED_ROLES: RolePair[] = [
  { text: '--color-text-primary', background: '--color-surface' },
  { text: '--color-text-secondary', background: '--color-surface-panel' },
  { text: '--on-accent', background: '--fill-accent' },
  { text: '--text-accent', background: '--bg-accent' },
  { text: '--text-selected', background: '--bg-selected' },
  { text: '--text-label', background: '--bg-label' },
  { text: '--text-success', background: '--bg-success' },
  { text: '--text-warning', background: '--bg-warning' },
  { text: '--text-danger', background: '--bg-danger' }
];

const LANDING_ROLES: RolePair[] = [
  { text: '--color-text-primary', background: '--wash-rose' },
  { text: '--color-text-on-dark-secondary', background: '--stage-base' },
  { text: '--color-text-on-dark-secondary', background: '--stage-glow' },
  { text: '--color-text-on-dark-secondary', background: '--stage-glow-rose' }
];

const PALETTES: Record<Surface, string[]> = {
  landing: [
    ...steps('red', [50, 200, 500, 600, 700, 900, 950]),
    '--color-rose',
    ...steps('wine', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950])
  ],
  learning: [
    ...steps('petrol', [50, 100, 200, 300, 500, 700, 800, 900]),
    ...steps('slate', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950])
  ]
};

/** Tokens rendered through the current surface, so nothing here is a copy. */
@Component({
  selector: 'app-kit-foundations',
  imports: [KitSection],
  templateUrl: './kit-foundations.html',
  styleUrl: './kit-foundations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KitFoundations {
  protected readonly locale = inject(LocaleService);

  readonly surface = input.required<Surface>();

  protected readonly roles = computed(() =>
    this.surface() === 'landing' ? [...SHARED_ROLES, ...LANDING_ROLES] : SHARED_ROLES
  );
  protected readonly palette = computed(() => PALETTES[this.surface()]);

  protected readonly microSpaces = ['--space-3xs', '--space-2xs', '--space-xs', '--space-sm', '--space-md'];
  protected readonly macroSpaces = ['--panel-space', '--section-space'];
  protected readonly radii = ['--radius-control', '--radius-panel', '--radius-stage'];
}

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import { LanguageSwitcher } from '../../core/i18n/language-switcher/language-switcher';
import { LocaleService } from '../../core/i18n/locale.service';
import { LegalLinks } from '../../core/layout/legal-links/legal-links';
import { ThemeService } from '../../core/theme/theme.service';
import { KitControls } from './kit-controls/kit-controls';
import { KitFoundations } from './kit-foundations/kit-foundations';
import { KitLanding } from './kit-landing/kit-landing';
import { KitLearning } from './kit-learning/kit-learning';
import type { Surface } from './surface';

@Component({
  selector: 'app-style-guide',
  imports: [KitControls, KitFoundations, KitLanding, KitLearning, LanguageSwitcher, LegalLinks],
  templateUrl: './style-guide.html',
  styleUrl: './style-guide.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StyleGuide {
  protected readonly locale = inject(LocaleService);
  protected readonly theme = inject(ThemeService);

  protected readonly surface = signal<Surface>('landing');
  protected readonly surfaces = computed<{ value: Surface; label: string }[]>(() => [
    { value: 'landing', label: this.locale.t().styleGuide.surfaceLanding },
    { value: 'learning', label: this.locale.t().styleGuide.surfaceLearning }
  ]);
  protected readonly intro = computed(() => {
    const t = this.locale.t().styleGuide;

    return this.surface() === 'landing'
      ? { heading: t.landingIntro, principles: t.landingPrinciples }
      : { heading: t.learningIntro, principles: t.learningPrinciples };
  });
}

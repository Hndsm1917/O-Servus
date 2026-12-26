import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { LegalLinks } from '../../../../core/layout/legal-links/legal-links';
import { Aside } from '../aside/aside';
import { SaveStatus } from '../save-status/save-status';

@Component({
  selector: 'app-learning-layout',
  imports: [Aside, LegalLinks, RouterOutlet, SaveStatus],
  templateUrl: './learning-layout.html',
  styleUrl: './learning-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LearningLayout {}

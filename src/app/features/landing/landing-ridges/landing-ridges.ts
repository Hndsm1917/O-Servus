import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject
} from '@angular/core';

/** How far each ridge drifts, as a share of its own height. */
const DEPTHS = { far: 6, mid: 13, near: 22 } as const;

/**
 * The Alpine backdrop: three ridges that drift at different speeds as their
 * section crosses the viewport, which reads as depth without a single image
 * file. The silhouettes are inline SVG stretched to any viewport, so the
 * effect costs nothing to load and survives every resolution.
 *
 * It's a standalone layer rather than part of one section because the same
 * motif carries the hero, the Austria band and the sign-up form — each host
 * tunes it through the --ridge-* custom properties.
 *
 * Scroll work is one rAF-batched read per frame, only while the section is
 * near the viewport, and the whole effect is skipped for visitors who asked
 * for reduced motion.
 */
@Component({
  selector: 'app-landing-ridges',
  templateUrl: './landing-ridges.html',
  styleUrl: './landing-ridges.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ridges', 'aria-hidden': 'true' }
})
export class LandingRidges {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  private frame = 0;

  constructor() {
    afterNextRender(() => this.start());
  }

  private start(): void {
    const element = this.host.nativeElement;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const onScroll = (): void => {
      if (this.frame) return;
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.update(element);
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          window.addEventListener('scroll', onScroll, { passive: true });
          this.update(element);
        } else {
          window.removeEventListener('scroll', onScroll);
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(element);

    this.destroyRef.onDestroy(() => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (this.frame) cancelAnimationFrame(this.frame);
    });
  }

  private update(element: HTMLElement): void {
    const rect = element.getBoundingClientRect();
    const travel = window.innerHeight + rect.height;

    // -0.5 when the band is just below the fold, +0.5 once it has left the top.
    const progress = (window.innerHeight - rect.top) / travel - 0.5;

    element.style.setProperty('--parallax-far', String(progress * DEPTHS.far));
    element.style.setProperty('--parallax-mid', String(progress * DEPTHS.mid));
    element.style.setProperty('--parallax-near', String(progress * DEPTHS.near));
  }
}

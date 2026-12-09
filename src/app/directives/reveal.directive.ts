import { Directive, ElementRef, NgZone, OnDestroy, OnInit } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollService } from '../services/scroll.service';

/**
 * Uncovers an element with a clip wipe (top to bottom) the first time it scrolls into view.
 * Used sparingly on headings and key blocks; it is not meant for every card.
 *
 * Example: `<h2 appReveal>Projects</h2>`
 */
@Directive({
  selector: '[appReveal]',
})
export class RevealDirective implements OnInit, OnDestroy {
  private tween?: gsap.core.Tween;

  constructor(
    private element: ElementRef<HTMLElement>,
    private zone: NgZone,
    private scroll: ScrollService,
  ) {}

  /**
   * Hides the element behind a clip-path, then plays a one-time wipe when its top reaches
   * 85% of the viewport height. With reduced motion the element is simply left visible.
   *
   * Example: clip-path goes from `inset(0 0 100% 0)` (nothing visible) to `inset(0 0 0% 0)` (all visible).
   */
  ngOnInit(): void {
    if (this.scroll.reducedMotion) return;

    this.zone.runOutsideAngular(() => {
      gsap.registerPlugin(ScrollTrigger);
      this.tween = gsap.fromTo(
        this.element.nativeElement,
        { clipPath: 'inset(0 0 100% 0)' },
        {
          clipPath: 'inset(0 0 0% 0)',
          duration: 0.9,
          ease: 'power3.out',
          scrollTrigger: { trigger: this.element.nativeElement, start: 'top 85%', once: true },
        },
      );
    });
  }

  /** Kills the tween and its ScrollTrigger so removed elements do not keep listening to scroll. */
  ngOnDestroy(): void {
    this.tween?.scrollTrigger?.kill();
    this.tween?.kill();
  }
}

import { Injectable, NgZone } from '@angular/core';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

/**
 * Owns the page's smooth scrolling and keeps GSAP ScrollTrigger in step with it.
 * Lenis produces the smoothed scroll position; GSAP's ticker drives Lenis every frame,
 * so animations and scrolling always read the same position.
 */
@Injectable({ providedIn: 'root' })
export class ScrollService {
  private lenis?: Lenis;

  constructor(private zone: NgZone) {}

  /** True when the visitor asked the OS for less motion. */
  get reducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Starts smooth scrolling once for the whole app (safe to call again; it does nothing).
   * With reduced motion we skip Lenis entirely and leave native scrolling in place.
   *
   * Example: `scroll.init()` in AppComponent.ngOnInit, then `<a href="#skills">` scrolls smoothly.
   */
  init(): void {
    if (this.lenis || this.reducedMotion) return;

    // Frame loops must not run inside NgZone, or Angular re-checks every component 60 times a second.
    this.zone.runOutsideAngular(() => {
      gsap.registerPlugin(ScrollTrigger);

      // `anchors: true` lets Lenis handle in-page `#id` links, replacing CSS scroll-behavior.
      this.lenis = new Lenis({ anchors: true });

      // 1) Every Lenis scroll event tells ScrollTrigger the new position.
      this.lenis.on('scroll', ScrollTrigger.update);

      // 2) GSAP's ticker calls Lenis each frame. The ticker's time is in seconds, Lenis wants milliseconds.
      gsap.ticker.add((seconds) => this.lenis?.raf(seconds * 1000));

      // 3) Lag smoothing would make GSAP skip time after a slow frame, which desyncs it from Lenis.
      gsap.ticker.lagSmoothing(0);
    });
  }

  /**
   * Freezes or resumes page scrolling (used while a full-screen menu is open).
   * `body { overflow: hidden }` alone does not stop Lenis, so we pause Lenis and lock the body.
   *
   * Example: `scroll.setPaused(true)` when the menu opens, `scroll.setPaused(false)` when it closes.
   */
  setPaused(paused: boolean): void {
    if (paused) this.lenis?.stop();
    else this.lenis?.start();
    document.body.style.overflow = paused ? 'hidden' : '';
  }

  /**
   * Scrolls to an element or `#id` selector, smoothly when Lenis is running and instantly otherwise.
   *
   * Example: `scroll.scrollTo('#contact')`.
   */
  scrollTo(target: string | HTMLElement): void {
    if (this.lenis) {
      this.lenis.scrollTo(target);
      return;
    }
    const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
    el?.scrollIntoView();
  }
}

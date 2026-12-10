import { Injectable } from '@angular/core';

/**
 * Scroll-related helpers. Scrolling itself is native, so trackpad, wheel and touch each keep the
 * feel of the visitor's platform; smooth jumps to `#id` links are CSS (`scroll-behavior` in styles.css).
 */
@Injectable({ providedIn: 'root' })
export class ScrollService {
  /** True when the visitor asked the OS for less motion. */
  get reducedMotion(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Freezes or resumes page scrolling by locking the body (used while a full-screen menu is open).
   *
   * Example: `scroll.setPaused(true)` when the menu opens, `scroll.setPaused(false)` when it closes.
   */
  setPaused(paused: boolean): void {
    document.body.style.overflow = paused ? 'hidden' : '';
  }
}

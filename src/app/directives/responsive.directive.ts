import { Directive, ElementRef, OnDestroy } from '@angular/core';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Subscription } from 'rxjs';

/** Viewport width at which components switch to their desktop layout. */
const DESKTOP_QUERY = '(min-width: 900px)';

/**
 * Adds the `pc` class to its element while the viewport is at least 900px wide,
 * and removes it below that, so components can style desktop and mobile separately.
 * (The CDK's own WebLandscape breakpoint starts at 1280px, which left many laptop windows on the phone layout.)
 *
 * Example: `<app-banner appResponsive>` gets class `pc` at 1024x768 or 1440x900, and loses it at 390x844.
 */
@Directive({
  selector: '[appResponsive]'
})
export class ResponsiveDirective implements OnDestroy {
  private subscription: Subscription;

  constructor(private element: ElementRef<HTMLElement>, private breakpointObserver: BreakpointObserver) {
    // `matches` is true exactly while the desktop query holds, so one toggle covers every size
    // (the old per-breakpoint logic left a stale class on tablets).
    this.subscription = this.breakpointObserver.observe(DESKTOP_QUERY).subscribe((result) => {
      this.element.nativeElement.classList.toggle('pc', result.matches);
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}

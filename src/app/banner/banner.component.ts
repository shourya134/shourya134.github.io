import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';
import { ScrollService } from '../services/scroll.service';
import type { HeroScene } from './hero-scene';

@Component({
  selector: 'app-banner',
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.css']
})
export class BannerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvas!: ElementRef<HTMLCanvasElement>;

  private scene: HeroScene | null = null;
  private destroyed = false;

  constructor(private zone: NgZone, private scroll: ScrollService) {}

  /**
   * Loads the 3D hero after first paint, in its own chunk, so the text appears immediately
   * and three.js never delays it. Skips the wait if the browser has no idle callback.
   *
   * Example: page loads -> headline shows -> ~100ms later the point cloud fades in.
   */
  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      const start = () =>
        import('./hero-scene').then(({ createHeroScene }) => {
          if (this.destroyed) return; // the component went away while the chunk was loading
          this.scene = createHeroScene(this.canvas.nativeElement, this.scroll.reducedMotion);
          // Only fade in when WebGL worked; otherwise the canvas stays hidden.
          if (this.scene) this.canvas.nativeElement.classList.add('ready');
        });
      if ('requestIdleCallback' in window) window.requestIdleCallback(start, { timeout: 1500 });
      else setTimeout(start, 200);
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.scene?.dispose();
  }
}

import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';
import { ScrollService } from '../services/scroll.service';
import { Backdrop, createBackdrop } from './backdrop';

@Component({
  selector: 'app-banner',
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.css']
})
export class BannerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('hero', { static: true }) private hero!: ElementRef<HTMLElement>;

  private backdrop: Backdrop | null = null;

  constructor(private zone: NgZone, private scroll: ScrollService) {}

  /**
   * Starts the 3D backdrop behind the hero text, outside Angular's zone so its animation frames
   * and pointer events do not trigger change detection.
   *
   * Example: page loads -> the contour field rolls behind the name -> moving the mouse raises a swell under it.
   */
  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.backdrop = createBackdrop(this.canvas.nativeElement, this.hero.nativeElement, this.scroll.reducedMotion);
    });
  }

  ngOnDestroy(): void {
    this.backdrop?.dispose();
  }
}

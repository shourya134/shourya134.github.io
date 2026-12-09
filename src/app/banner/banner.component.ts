import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';
import { ScrollService } from '../services/scroll.service';
import { ClothToy, createClothToy } from './cloth-toy';

@Component({
  selector: 'app-banner',
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.css']
})
export class BannerComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) private canvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('hero', { static: true }) private hero!: ElementRef<HTMLElement>;

  private toy: ClothToy | null = null;

  constructor(private zone: NgZone, private scroll: ScrollService) {}

  /**
   * Starts the curtain behind the hero text, outside Angular's zone so its animation frames
   * and pointer events do not trigger change detection.
   *
   * Example: page loads -> the curtain sways over the name -> moving the mouse across the hero ripples it.
   */
  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.toy = createClothToy(this.canvas.nativeElement, this.hero.nativeElement, this.scroll.reducedMotion);
    });
  }

  ngOnDestroy(): void {
    this.toy?.dispose();
  }
}

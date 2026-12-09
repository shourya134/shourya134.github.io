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

  private toy: ClothToy | null = null;

  constructor(private zone: NgZone, private scroll: ScrollService) {}

  /**
   * Starts the cloth toy outside Angular's zone so its animation frames and pointer events
   * do not trigger change detection.
   *
   * Example: page loads -> cloth hangs in the panel -> brushing the pointer across it ripples it.
   */
  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      this.toy = createClothToy(this.canvas.nativeElement, this.scroll.reducedMotion);
    });
  }

  ngOnDestroy(): void {
    this.toy?.dispose();
  }
}

import { AfterViewInit, Component, ElementRef, HostListener, NgZone, OnDestroy, QueryList, ViewChildren } from '@angular/core';
import { ScrollService } from '../services/scroll.service';

/** A nav entry: `id` is the section's DOM id on the page. */
interface NavLink {
  id: string;
  label: string;
}

@Component({
  selector: 'app-nav-menu',
  templateUrl: './nav-menu.component.html',
  styleUrls: ['./nav-menu.component.css']
})
export class NavMenuComponent implements AfterViewInit, OnDestroy {
  /** In the same order the sections appear on the page. */
  readonly links: NavLink[] = [
    { id: 'about', label: 'About' },
    { id: 'skills', label: 'Skills' },
    { id: 'wrk-exp', label: 'Work' },
    { id: 'projects', label: 'Projects' },
    { id: 'education', label: 'Education' },
    { id: 'contact', label: 'Contact' },
  ];

  isMenuOpen = false;
  /** Id of the section currently in view ('' while the hero is showing); drives the underline when nothing is hovered. */
  activeId = '';
  /** Underline position in px, relative to the link list (CSS variables --x and --w). */
  indicator = { x: 0, w: 0 };

  @ViewChildren('desktopLink') private desktopLinks!: QueryList<ElementRef<HTMLAnchorElement>>;
  private observer?: IntersectionObserver;

  constructor(private scroll: ScrollService, private zone: NgZone) {}

  /**
   * Starts watching the page sections so the nav knows which one the reader is in.
   * A section counts as "current" while it crosses a thin band 40% from the top of the viewport.
   *
   * Example: scrolling until `#skills` covers that band sets `activeId` to 'skills'.
   */
  ngAfterViewInit(): void {
    this.moveIndicator(this.activeId);

    // Outside the zone: only re-enter Angular when the active section actually changes.
    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(
        (entries) => {
          const hit = entries.find((e) => e.isIntersecting);
          const id = hit?.target.id === 'top' ? '' : hit?.target.id;
          if (hit && id !== undefined && id !== this.activeId) {
            this.zone.run(() => {
              this.activeId = id;
              this.moveIndicator(this.activeId);
            });
          }
        },
        { rootMargin: '-40% 0px -59% 0px' },
      );
      // The hero ('top') is observed too, so scrolling back up clears the highlight.
      ['top', ...this.links.map((l) => l.id)].forEach((id) => {
        const section = document.getElementById(id);
        if (section) this.observer!.observe(section);
      });
    });
  }

  /**
   * Slides the underline under the link for the given section id, or hides it for an unknown id.
   *
   * Example: `moveIndicator('projects')` sets `indicator` to that link's left offset and width;
   * `moveIndicator('')` (hero showing) collapses it to zero width.
   */
  moveIndicator(id: string): void {
    const link = this.desktopLinks?.toArray()[this.links.findIndex((l) => l.id === id)]?.nativeElement;
    this.indicator = link ? { x: link.offsetLeft, w: link.offsetWidth } : { x: this.indicator.x, w: 0 };
  }

  /** Opens or closes the mobile menu and freezes page scroll while it is open. */
  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
    this.scroll.setPaused(this.isMenuOpen);
  }

  /** Closes the mobile menu and restores page scroll. */
  closeMenu(): void {
    if (!this.isMenuOpen) return;
    this.isMenuOpen = false;
    this.scroll.setPaused(false);
  }

  /** Escape closes the mobile menu. */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMenu();
  }

  /** Keeps the underline aligned when the window is resized and link widths change. */
  @HostListener('window:resize')
  onResize(): void {
    this.moveIndicator(this.activeId);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.scroll.setPaused(false);
  }
}

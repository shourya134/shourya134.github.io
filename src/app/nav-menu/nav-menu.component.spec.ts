import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavMenuComponent } from './nav-menu.component';

describe('NavMenuComponent', () => {
  let component: NavMenuComponent;
  let fixture: ComponentFixture<NavMenuComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [NavMenuComponent] }).compileComponents();
    fixture = TestBed.createComponent(NavMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders a link per section for desktop and mobile', () => {
    const links = fixture.nativeElement.querySelectorAll('a[href^="#"]');
    // 1 brand link + 6 desktop + 6 mobile
    expect(links.length).toBe(1 + 2 * component.links.length);
  });

  it('opens and closes the mobile menu, and Escape closes it', () => {
    component.toggleMenu();
    expect(component.isMenuOpen).toBeTrue();
    component.onEscape();
    expect(component.isMenuOpen).toBeFalse();
    expect(document.body.style.overflow).toBe('');
  });
});

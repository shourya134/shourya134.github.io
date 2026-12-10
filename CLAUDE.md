# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a personal portfolio website built with Angular 15. The application is a single-page app showcasing personal information, education, skills, projects, work experience, and contact details.

## Development Commands

### Development Server
```bash
ng serve
# or
npm start
```
Runs dev server at http://localhost:4200/ with hot reload.

### Build
```bash
ng build
```
Production build outputs to `docs/` directory (configured for GitHub Pages deployment).

Development build with watch mode:
```bash
ng build --watch --configuration development
# or
npm run watch
```

### Testing
```bash
ng test
# or
npm test
```
Runs unit tests via Karma.

### Deployment
```bash
ng deploy
```
Deploys to GitHub Pages using `angular-cli-ghpages`.

### Code Generation
```bash
ng generate component component-name
ng generate directive|pipe|service|class|guard|interface|enum|module
```

## Architecture

### Application Structure

The app uses a **single-page, component-based architecture** with all sections rendered on one page via `app.component.html`. There is no routing configured - the entire portfolio is displayed as a vertical stack of components.

**Component Layout** (in order of appearance):
1. `NavMenuComponent` - Fixed solid nav bar with scroll-spy underline and a mobile overlay menu
2. `BannerComponent` - Hero (`#top`) with a 3D contour-field backdrop that follows the cursor (`backdrop.ts`)
3. `PersonalInfoComponent` - About (`#about`)
4. `SkillsComponent` - Grouped skills (`#skills`)
5. `WorkExpComponent` - Work experience (`#wrk-exp`)
6. `ProjectsComponent` - Expandable project rows (`#projects`)
7. `EducationComponent` - Education (`#education`)
8. `ContactComponent` - Contact and footer (`#contact`)

The nav links follow the same order as the page. Design direction and progress are tracked in `REDESIGN_PLAN.md`.

All components are declared in `app.module.ts` and composed in `app.component.html`.

### Responsive Design System

The app implements a **custom responsive directive** (`ResponsiveDirective`) that uses Angular CDK's BreakpointObserver:

- Applied to all main components via `appResponsive` attribute
- Observes one query, `(min-width: 900px)` (the CDK's `WebLandscape` starts at 1280px, too wide for many laptop windows)
- Toggles the `pc` CSS class on the host: present at 900px and wider, absent below
- Allows components to style differently for mobile vs desktop

When modifying components, ensure responsive behavior is preserved by:
- Keeping the `appResponsive` directive on all main components
- Using the `pc` class for desktop-specific styles
- Testing on both mobile and desktop viewports

### Key Technologies

- **Angular 15.1** with TypeScript 4.9
- **Angular CDK 15.1** for layout utilities (BreakpointObserver)
- **GSAP + ScrollTrigger** for scroll-driven motion; scrolling itself is native (CSS `scroll-behavior` smooths `#id` links)
- **Instrument Sans** variable font, self-hosted through `@fontsource-variable/instrument-sans`
- No icon library: the design uses text only
- Design tokens (`--sw-*` colours, type scale, 12-column grid, nav height) live in `src/styles.css`; sections share the `.sw-section` / `.sw-grid` classes
- **Strict TypeScript** mode enabled
- **Karma + Jasmine** for testing

### Build Configuration

- **Output directory**: `docs/` (GitHub Pages compatible)
- **Production budgets**:
  - Initial bundle: 500kb warning, 1mb error
  - Component styles: 10kb warning, 15kb error
- **Development mode**: Includes source maps, no optimization

## Code conventions

- Every function has a short docstring (what it does, which part of the code produces the result, an example). Complex functions also get inline comments and a worked example.
- Frame loops and observers run outside `NgZone` (`runOutsideAngular`); honour `prefers-reduced-motion` through `ScrollService.reducedMotion`.

## Testing note

Use `npm run test:ci` to run the tests once: `ng test` stays running on newer Node, while this exits with 0 (passed), 1 (failed) or 2 (no result in 3 minutes). It needs a Chromium browser and falls back to Edge; set `CHROME_BIN` to use another.

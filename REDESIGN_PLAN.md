# Portfolio modernization: Swiss editorial with an interactive curtain hero

## Context
The site is an Angular 15 single-page portfolio (stacked components, no routing, `docs/` output for GitHub Pages). Goal: a more interactive but professional look. Direction: **Swiss editorial** (strict 12-column grid, one typeface, paper / ink / one orange accent, restrained motion) with **one interactive 2D physics piece**: a swaying curtain behind the hero text that flips the text colour wherever it overlaps. Hosted on GitHub Pages (static only, `docs/` output).

## Progress
- [x] Step 0: dependencies, router removal, spec fix, design tokens
- [x] Step 1: `ScrollService` + `reveal` directive
- [x] Step 2: `NavMenuComponent`
- [x] Step 3: `BannerComponent` (hero + curtain)
- [x] Step 4: `PersonalInfoComponent` (About)
- [x] Step 5: `SkillsComponent`
- [x] Step 6: `ProjectsComponent`
- [x] Step 7: `WorkExpComponent` and `EducationComponent`
- [x] Step 8: `ContactComponent` and footer
- [x] Step 9: polish, remove `boxicons` and the Google Fonts import
- [ ] Deploy: rebuild `docs/` (`ng build`) and push, or `ng deploy`

## Decisions that changed the original plan
| Original plan | What happened | Why |
|---|---|---|
| One lightweight 3D hero (Three.js point cloud) | Replaced by a canvas 2D cloth simulation; `three` and `@types/three` removed | The 3D chunk was 464 kB (95 kB transferred), the cloud sat behind the name, and it did not fit phone screens |
| Cloth in its own bordered panel | Cloth is now a full-hero curtain behind the text | Asked for: curtain in the background, text changes colour where they overlap |
| Snake or other swipe game | Not built | Swipes fight with page scrolling on phones |
| Nav text blended over content | Nav is a solid paper bar with a bottom rule | Text overlapping content looked less clean |
| Extra breathing room above anchored sections | Removed; sections stop flush under the nav | Showed a sliver of the previous section and a double rule |
| `ResponsiveDirective` on the CDK breakpoints | Single `(min-width: 900px)` query toggling `pc` | The CDK's `WebLandscape` starts at 1280px, so many laptop windows got the phone layout |
| Fix the directive's leak with `takeUntil` / `DestroyRef` | Subscription stored and unsubscribed in `ngOnDestroy` | `DestroyRef` does not exist in Angular 15 |
| Hover-preview project list | Native `<details>` rows | Accessible, no JavaScript |
| Icon replacements (inline SVG) | No icons at all | The text-only design did not need them |
| Lenis smooth scrolling | Removed; native scrolling plus CSS `scroll-behavior: smooth` | Trackpads felt choppy: Lenis eased on top of the OS momentum |
| Phone numbers in contact | Removed | Decided: show email, LinkedIn and GitHub only |

## Page structure (same order in the page and the nav)
| Section | Component | Anchor id |
|---|---|---|
| Hero with curtain | `BannerComponent` | `top` (not in the nav; brand link and scroll-spy reset) |
| About | `PersonalInfoComponent` | `about` |
| Skills (grouped rows, no bars) | `SkillsComponent` | `skills` |
| Work (newest first, ordered list) | `WorkExpComponent` | `wrk-exp` |
| Projects (expandable rows) | `ProjectsComponent` | `projects` |
| Education | `EducationComponent` | `education` |
| Contact and footer (inverted black section) | `ContactComponent` | `contact` |

## Dependencies
Added: `gsap` (ScrollTrigger included), `@fontsource-variable/instrument-sans`.

Removed: `@angular/router`, `@angular/animations`, `boxicons`, `three`, `@types/three`; `app-routing.module.ts`, `make-responsive.directive.*` (unused stub), `hero-scene.ts`.

Kept: `@angular/cdk` (`BreakpointObserver`), `angular-cli-ghpages`, Karma/Jasmine.

## Design tokens (`src/styles.css`, `--sw-` prefix)
- Colours: paper `#EFEFEC`, ink `#000000`, mute `#66665F` (5.2:1 on paper), signal `#FF3B00` (the single accent).
- Type: Instrument Sans Variable (self-hosted). Fluid scale `--sw-step-0` to `--sw-step-3`.
- Layout: 12-column `.sw-grid`, `--sw-gutter`, `--sw-margin`. Shared `.sw-section`, `.sw-title` (sticky on desktop) and `.sw-body` classes.
- Nav: `--sw-nav-h: clamp(3.5rem, 7vh, 5rem)`. Every `[id]` gets `scroll-margin-top: calc(var(--sw-nav-h) - 1px)`, so anchors stop flush under the bar.
- Focus: visible 2px signal outline. `prefers-reduced-motion` shortens transitions globally.

## How the main pieces work
- **`ScrollService`**: scrolling is native. Exposes `reducedMotion`, and `setPaused()` locks the body while the mobile menu is open. `#id` links are smoothed by CSS, except under reduced motion.
- **`RevealDirective` (`appReveal`)**: clip-path wipe once when an element reaches 85% of the viewport. Used only on the hero name and the contact email.
- **Nav**: fixed bar; sliding underline (CSS variables `--x` / `--w`); scroll-spy via `IntersectionObserver` (band 40% from the top); mobile text toggle with a full-screen overlay, Escape closes it.
- **Curtain (`banner/cloth-toy.ts`)**: Verlet cloth, about 28px node spacing, pinned along the top. Drawn in white on a canvas above the text with `mix-blend-mode: difference`: pale page becomes dark fabric, black text becomes light. Folds are shaded by how squeezed each cell is. Idle motion is two travelling sine waves. The canvas ignores the pointer; listeners are on the hero, so links stay clickable and page scrolling is unaffected. It overhangs the screen sides so its edges never show, pauses off-screen, and renders one still frame under reduced motion.
- **`ResponsiveDirective`**: toggles `pc` on the host at 900px and wider. Components style the desktop layout with `:host(.pc)`.

## Constraints and risks
- Local Node is v24 while Angular CLI 15.1 supports 14/16/18. Builds and tests work, but `ng build` and `ng test` do not exit after finishing (they idle until killed). If this causes trouble, use Node 18.
- Bundle budget: initial 500kb warn / 1mb error. Currently about 324 kB (101 kB transferred), no lazy chunks.
- On phones, vertical drags over the hero scroll the page; sideways drags brush the curtain and taps poke it.
- `docs/` is not rebuilt during development. Only `ng build` or `ng deploy` updates the live site.
- `<base href="/">` is correct for a user site (`shourya134.github.io`); assets use relative paths.

## Open items
- Curtain tuning, to judge by eye in a real browser: wave speed and strength, fold shading, how far it hangs (`HANG` in `cloth-toy.ts`).
- `src/assets/favicon.png` is 201 KB; `profil_pic-removebg-preview.png`, `image.jpg` and `newng.jpg` are unused. Resize or delete.
- "Implemented a bank teller" still describes an NBA betting suggestion system. Check the intent.
- Education and work entries have no verified dates beyond what was already on the site.
- Lighthouse and a real-phone check have not been run.

## Code conventions
- Every function has a docstring of 2-3 lines: what it does, which part of the code produces the result, and an example. Complex functions (cloth step, reveal directive, scroll-spy) get extra inline comments and a worked example. Trivial ones get a short docstring only.
- Small diffs per step; no giant commits.

## Verification
- Production build passes with no budget warnings (`ng build`). Check the initial bundle size.
- `ng serve`, then check desktop and phone widths (the `pc` class), keyboard focus, reduced motion on, and that no horizontal scroll appears.
- Tests: 19 specs pass (`ng test`). Needs a Chromium browser; without Chrome, point Karma at Edge: `CHROME_BIN="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" ng test --watch=false --browsers=ChromeHeadless`. Stop it with Ctrl+C once `TOTAL: ... SUCCESS` prints.
- `npx http-server docs` to smoke-test the built output the way GitHub Pages serves it.

# 0091. Landing-page motion stack and asset isolation

- Date: 2026-11-28
- Status: Accepted
- Decided by: project owner and engineering lead

## Context

The public site under `site/` deploys directly to GitHub Pages with no CI build step (decision 0080), under strict Content Security Policy (`default-src 'none'; script-src 'self'; style-src 'self'`), zero external CDN loads, zero cookies, deterministic `?v=<sha256>` asset stamps (`tools/stamp-site.ts`), and full permissive open-source licence hygiene across the repository.

Redesigning the public showcase pages (`site/index.html`, `site/compare.html`, and `site/design-system.html`) from scratch for scroll-driven storytelling, multi-plane parallax, sticky stacking chapters, bespoke SVG ink stroke drawing, kinetic typography, and a live hand-sketched Canvas 2D footer landscape raised two architectural constraints:

1. `site/404.html` and existing stylesheet checks depend directly on `site/assets/site.{css,js}`, `motion.{css,js}`, and `playgrounds.{css,js}`. Rewriting `site.css` in place would risk regressions on `404.html` and inherit legacy layout cascades.
2. Rich scrollytelling and smooth inertial scroll require a compact, CSP-clean browser motion stack whose licence is compatible with open-source redistribution and whose runtime footprint stays well below the 1 MB text-scan ceiling.

## Options considered

- **GSAP + ScrollTrigger.** Rejected: distributed under Webflow's proprietary Standard "No Charge" licence, which is not an OSI open-source licence and includes non-compete and redistribution restrictions unsuitable for vendoring into this repository.
- **AOS (Animate On Scroll).** Rejected: supports only basic one-shot viewport fade-ins rather than scroll-scrubbed timelines, continuous parallax progress, SVG stroke drawing, or spring physics.
- **Three.js / WebGL for the footer battleground.** Rejected: adds ~200 KB+ and WebGL startup latency for an artwork whose editorial ink-and-graphite storyboard look is crisper and zero-dependency in HiDPI Canvas 2D.
- **Self-hosted MIT `animejs` v4 + `lenis` bundle, native CSS Scroll-Driven Animations, procedural Canvas 2D, and isolated `landing.*` assets.** Chosen: both libraries are MIT-licensed, tree-shake cleanly via `Bun.build` into one static CSP-safe IIFE, pair naturally with progressive `@supports (animation-timeline: view())` CSS, and leave `site/404.html` and legacy `site.css` / `vignettes.{css,js}` untouched.

## Decision

1. **Self-hosted MIT vendor bundle:** Pin `animejs` and `lenis` in the root `workspaces.catalog` and `tools/package.json` `devDependencies` (keeping them out of the shipped app's runtime notices). `tools/build-site-vendor.ts` deterministically bundles tree-shaken `animejs` v4 primitives (`animate`, `createTimeline`, `onScroll`, `stagger`, `spring`, `createSpring`, `svg`, `waapi`, `utils`, `splitText`, `engine`) and `Lenis` into `site/assets/landing-vendor.js` (exposing `window.ManentVendor` and `window.ManentAnime`) and writes both MIT notices to `site/assets/vendor-LICENSE.txt`. The minified bundle is listed in `.prettierignore` alongside `site/assets/motion.js` and verified by `tools/test/build-site-vendor.test.ts`.
2. **Progressive scrollytelling and reduced-motion discipline:** `site/index.html`, `site/compare.html`, and `site/design-system.html` layer native CSS Scroll-Driven Animations (`@supports (animation-timeline: view())` and `scroll(root)`), `animejs` `onScroll` / `svg.createDrawable` / `spring` choreography, `Lenis` smooth scroll, and a procedural HiDPI Canvas 2D footer stage (`site/assets/footer-sketch.js`). `Lenis` and all continuous loops disable cleanly when `prefers-reduced-motion: reduce` or `html[data-motion="paused"|"reduce"]` is active, pause offscreen via `IntersectionObserver` and `visibilitychange`, and stop while modal `<dialog>` elements are open.
3. **Asset isolation from legacy pages:** `site/404.html` and the legacy `site.css` / `vignettes.{css,js}` stylesheets remain intact. `site/index.html`, `site/compare.html`, and `site/design-system.html` share the ground-up `site/assets/landing.css`, `landing-vendor.js`, and `footer-sketch.js` stack alongside page-specific controllers (`landing.js`, `compare.{css,js}`, `design-system.{css,js}`) and shared `motion.{css,js}`, `site.js`, and `playgrounds.{css,js}` contracts, observing theme and motion attributes on `document.documentElement` via `MutationObserver`.

## Consequences and trade-offs

- GitHub Pages keeps its zero-build static deployment (`.github/workflows/pages.yml`), while `site/index.html`, `site/compare.html`, and `site/design-system.html` drop legacy `site.css` and `vignettes.css` (~92 KB) in favour of one shared ground-up cascade and a 91.1 KB minified (33.2 KB gzipped) self-hosted `animejs@4.5.0` + `lenis@1.3.28` motion runtime measured by `tools/build-site-vendor.ts`.
- Updating `animejs` or `lenis` requires running `bun tools/build-site-vendor.ts` followed by `bun tools/stamp-site.ts`, enforced automatically by `tools/test/build-site-vendor.test.ts` and `tools/test/site.test.ts`.
- Any edit to `site/assets/landing-vendor.js` is checked statically for CSP-unsafe patterns (`setAttribute("style")`, `<style>` injection, `eval`, `new Function`) and bounded under 128 KB.

## Revisit when

- Native browser scroll-driven animations and smooth scroll physics cover every scrollytelling primitive across all target browsers without a JavaScript runtime, allowing `landing-vendor.js` to be retired.
- `site/404.html` also migrates onto `landing.css`, allowing legacy `site.css` and `vignettes.{css,js}` to be retired.

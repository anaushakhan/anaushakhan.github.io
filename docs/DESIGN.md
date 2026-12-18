---
name: Theoretical Physics Portfolio — UI v2
description: Visual language, design tokens, and 3D hero guidelines for Syed Anausha Bin Zakir Khan's personal academic website.
colors:
  primary: "#0b1120"
  surface: "#101827"
  surface-canvas-mid: "#081426"
  surface-canvas-edge: "#050b16"
  surface-horizon: "#01040a"
  surface-funnel: "#0d2138"
  ink: "#e2e8f0"
  body: "#c3cede"
  muted: "#9fb0c3"
  accent: "#c9a96e"
  accent-hover: "#d8ba85"
  accent-ink: "#171208"
  photon-ray: "#ffc766"
  photon-head: "#ffd27a"
  photon-ring: "#7dd3fc"
  grid-wire: "#8fb8dd"
  dust-particle: "#9fd8f5"
  star-field: "#cfe4ff"
  metric-ink: "#eee8d8"
typography:
  display-hero:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 64px
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: -0.01em
  headline-section:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 48px
    fontWeight: 400
    lineHeight: 1.18
    letterSpacing: -0.01em
  headline-side:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.3
  headline-card:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 23px
    fontWeight: 400
    lineHeight: 1.35
  headline-note:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.35
  body-lead:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.55
  body-lg:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.65
  body-md:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.65
  body-sm:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.65
  label-nav:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.2
  label-eyebrow:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
  label-meta:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.4
  label-scale:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1.2
  mark-initial:
    fontFamily: Georgia, "Times New Roman", serif
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 2px
rounded:
  none: 0px
  lg: 12px
  btn: 12px
spacing:
  gutter-min: 24px
  gutter-max: 80px
  nav-height: 72px
  nav-height-mobile: 56px
  section-pad-top: 120px
  section-pad-top-mobile: 96px
  section-pad-bottom: 72px
  section-pad-bottom-mobile: 48px
  grid-gap: 48px
  card-gap: 24px
  card-padding: 32px
  card-padding-mobile: 24px
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.btn}"
    height: 48px
    padding: 24px
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.accent-ink}"
  button-secondary:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    rounded: "{rounded.btn}"
    height: 48px
    padding: 24px
  research-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
    rounded: "{rounded.lg}"
    padding: "{spacing.card-padding}"
  hero-visual:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
---

# Theoretical Physics Portfolio — DESIGN.md

## Overview

Personal academic website for **Syed Anausha Bin Zakir Khan** (MSc Physics, IIT (ISM) Dhanbad), focused on theoretical physics, gauge theories, differential geometry, and quantum gravity.

- **Aesthetic direction:** Quiet academic editorialism paired with an interactive relativistic visualization. Deep midnight navy surfaces, warm brass-gold accents, classic serif typography, and hairline structural dividers—without photographs, decorative clutter, or generic SaaS tropes.
- **UI v2 architecture:** Split hero (`5fr / 6fr`), split navigation (`nav-split`) anchored by the `AK` initial mark, block buttons (`12px` radius), generous vertical rhythm, and a three-column closing footer.

## Colors

| Role | Token / CSS Variable | Hex / Value | Usage |
| --- | --- | --- | --- |
| Ground | `primary` (`--g-main`) | `#0b1120` | Page background, fixed nav bar, favicon fill, `theme-color` |
| Surface | `surface` (`--g-card`) | `#101827` | `.hero-visual` frame, `.research-card` buttons |
| Primary Ink | `ink` (`--ink`) | `#e2e8f0` | Headings (`h1`–`h3`), nav links, interactive labels |
| Body Text | `body` (`--body`) | `#c3cede` | Prose paragraphs, list items, card descriptions |
| Muted Text | `muted` (`--muted`) | `#9fb0c3` | Section intros, status tags (`Coming Soon`), legal metadata |
| Accent | `accent` (`--accent`) | `#c9a96e` | `AK` monogram, eyebrows, category tags, primary CTA fill, hover borders, focus rings |
| Accent Hover | `accent-hover` | `#d8ba85` | `.btn--primary:hover` background |
| Accent Ink | `accent-ink` (`--accent-ink`) | `#171208` | Text on `--accent` backgrounds (`.btn--primary`, `.skip-link`) |
| Hairline | `--line` | `rgba(226, 232, 240, 0.14)` | Nav bottom rule, card/frame borders, list dividers, footer rules |
| Scene & Geodesics | `photon-ray`, `photon-ring`, `grid-wire` | `#ffc766`, `#7dd3fc`, `#8fb8dd` | Three.js Schwarzschild photon paths, photon sphere torus, Flamm wireframe |

## Typography

A single serif stack (`--display: Georgia, "Times New Roman", serif`) governs both display and body copy, keeping an academic monograph feel.

- **Scale & hierarchy:**
  - **Hero `h1`:** `clamp(40px, 4.4vw, 64px)` (`clamp(34px, 9vw, 44px)` on `<=767px`), weight `400`, line-height `1.12`, tracking `-0.01em`.
  - **Section `h2`:** `clamp(30px, 3vw, 48px)`, weight `400`, line-height `1.18`, tracking `-0.01em`.
  - **Card / Note `h3`:** `23px` (research cards) and `22px` (notes), weight `400`.
  - **Body & Prose:** `17px` base (`18px` in About/intro, `20px` hero lead), line-height `1.65`, line lengths capped (`34ch` hero lead, `52ch` footer close, `62ch` body paragraphs).
  - **Metadata & Eyebrows:** `13px`–`14px` in `--accent` or `--muted`, weight `500`.
  - **Math:** Rendered via KaTeX (`katex/dist/katex.min.css`) in `.bh-metric-eq` with `text-shadow: 0 1px 12px rgba(0, 0, 0, 0.85)`.

## Layout

- **Container:** `.wrap` uses `width: min(100% - 2 * var(--gut), 1280px)` with fluid horizontal gutter `--gut: clamp(24px, 5.55vw, 80px)`.
- **Navigation:** Fixed `72px` (`56px` mobile) opaque header with `AK` monogram left, 4 anchor links (`Home`, `About`, `Research`, `Notes`) pushed left of center, and primary CTA on the right (hidden below `1024px`).
- **Hero (`#home`):** `min-height: 100svh`, top-aligned `5fr 6fr` grid with `48px` gap. Stacks to `1fr` below `1024px` (text first, visual below).
- **Sections:** Vertical rhythm `--padt: 120px`, `--padb: 72px` (`96px / 48px` on `<=767px`); `scroll-margin-top: var(--nav)` on `section[id]`.
  - `#about`: `6fr 5fr` grid (narrative left, hairline-divided `Research Interests` list right).
  - `#research`: `repeat(2, 1fr)` grid (`24px` gap), collapsing to `1fr` below `768px`.
  - `#notes`: Full-width hairline-separated rows (`.note-item`), stacking status below `768px`.
- **Footer (`.closing`):** Closing `Publications` prompt + CTA, 3-column directory (`Site`, `Affiliation`, `This site`), and legal row.

## Elevation & Depth

This design avoids heavy drop shadows, relying on **tonal layering** and **`1px` hairlines** (`--line`):

- Ground (`#0b1120`) → elevated surface (`#101827`) with `1px solid var(--line)`.
- Interactive hover on `.research-card` shifts border to `--accent` with a crisp `0 0 0 1px var(--accent)` ring and `-2px` Framer Motion lift.
- The `.bh-controls` HUD floats over the WebGL canvas using `rgba(7, 13, 24, 0.88)` and `1px solid var(--line)`.
- Depth inside the hero canvas comes from Three.js `ACESFilmicToneMapping` + `UnrealBloomPass` (`strength: 0.3`, `radius: 0.5`, `threshold: 0.5`).

## Shapes

- **Block radii (`data-buttons="block"`):** Consistently `12px` (`--r-lg` and `--r-btn`) across `.btn`, `.hero-visual`, `.bh-controls`, `.research-card`, and `public/favicon.svg`.
- **Editorial rows:** Sharp `0px` corners with `1px` horizontal hairlines for `.interest-rows li`, `.note-item`, and footer bands.

## Components

- **Monogram Mark (`.mark--initial`):** `AK` in Georgia `22px` weight `600`, `2px` tracking, `--accent` ink.
- **Buttons (`.btn--primary`, `.btn--secondary`):** `min-height: 48px`, `0 24px` padding, `12px` radius, subtle Framer Motion `whileHover={{ y: -2 }}` and `whileTap={{ y: 0, scale: 0.98 }}`.
- **Research Cards (`.research-card`):** Semantic `<button type="button">` tiles with `data-project` slug attributes, category eyebrow, title, and concise abstract.
- **Black Hole Scene (`src/BlackHoleScene.jsx`):** Lazy-loaded WebGL Schwarzschild null-geodesic simulator (`r_s = 2`, photon sphere `r = 3`, `b_c = 3√3 M`) featuring:
  - Interactive `#bh-impact` range slider (`0.70 b_c` to `1.30 b_c`, default `0.92`) with live `#bh-fate` physical readout (Captured / Critical / Scattered deflection angle).
  - Proximity-coupled KaTeX Schwarzschild metric overlay (`.bh-metric`) that fades in as the featured photon approaches `r = 3`.
  - Full `useReducedMotion()` / `prefers-reduced-motion` support (static mid-trajectory render, zero camera drift, `0.01ms` CSS transitions).

## Do's and Don'ts

- **Do** preserve the navy/gold palette (`#0b1120` / `#c9a96e`), Georgia serif hierarchy, and `1px` hairline structural rhythm across all future pages or modals.
- **Do** guard every motion and WebGL animation behind `MotionConfig reducedMotion="user"` and `useReducedMotion()`, plus graceful WebGL failure fallback.
- **Do** render mathematical expressions with KaTeX rather than plain-text approximations or raster images.
- **Don't** introduce purple/violet accents, bright white cards, unrequested stock photography, or pill-shaped buttons (`9999px`) that break `data-buttons="block"`.
- **Don't** omit keyboard focus outlines (`:focus-visible` 2px `--accent` outline) or `.skip-link` accessibility affordances.

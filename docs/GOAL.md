# Project Goals — `anaushakhan.github.io`

> Personal academic website of **Syed Anausha Bin Zakir Khan** (MSc Physics, IIT (ISM) Dhanbad) showcasing theoretical physics research, mathematical expositions, and interactive physics visualizations.

---

## 1. Core Vision

Build a fast, austere, mathematically authentic personal research home on GitHub Pages that reflects the precision of theoretical physics—combining clean editorial prose with interactive, physically accurate simulations (beginning with Schwarzschild null geodesics in the hero).

---

## 2. Strategic Goals & Milestones

### Milestone 1 — Foundation & Interactive Hero *(Completed)*
- [x] Migrate the plain static HTML/CSS site to a modular **React 19 + Vite 8** codebase (`base: './'` for GitHub Pages compatibility).
- [x] Implement the **UI v2** dark navy/gold editorial layout (`src/App.jsx`, `src/style.css`, `AK` monogram & `favicon.svg`) with Framer Motion entrance/scroll animations and reduced-motion compliance.
- [x] Build an interactive Three.js **Schwarzschild Black Hole** hero (`src/BlackHoleScene.jsx`) integrating RK4 null geodesics rendered as fabric-coupled surface ribbons, a ray-marched shadow with lensed starfield, Flamm funnel grid, KaTeX Schwarzschild metric overlay, and an interactive impact-parameter slider (`0.70 b_c` – `1.30 b_c`).
- [x] Configure automated **GitHub Actions** build & deployment to GitHub Pages (`.github/workflows/deploy.yml`).

### Milestone 2 — Interactive Research & Notes Content *(Next)*
- [ ] **Research Detail Views:** Wire `.research-card` buttons (`data-project` slugs already in place) to accessible detail modals or dedicated project views with full derivations, references, and figures.
- [ ] **Exposition & Notes Publishing:** Replace `Coming Soon` placeholders in `#notes` with readable technical notes rendered with KaTeX (Dyson Expansion & Wick's Theorem, Differential Geometry, Generalized Global Symmetries, Black Holes & the Membrane Paradigm).
- [ ] **Publications Section:** Populate the footer `Publications` section once preprints/papers are available (arXiv / DOI links).

### Milestone 3 — Documentation, Quality & Maintainability *(In Progress / Ongoing)*
- [x] Establish single-source-of-truth project docs in `docs/` (`DESIGN.md`, `GOAL.md`, `TRACKER.md`) and enforce one-sentence agent change logging.
- [ ] **Sync Repository Docs:** Update `README.md` and `AGENTS.md` to reflect the React + Vite + Three.js architecture (removing stale "vanilla, no framework" / `src/main.js` notes).
- [ ] **Performance & Accessibility Audit:** Keep Three.js lazy-loaded (`React.lazy` + `Suspense`), verify WebGL fallback/cleanup, maintain WCAG AA contrast on `#0b1120`/`#101827`, and ensure clean responsive behavior at mobile breakpoints (`<=640px`, `<=767px`, `<=1023px`).

---

## 3. Non-Goals & Guardrails

- **No framework bloat or CMS backend:** Keep the site a pure client-rendered static Vite bundle deployable to GitHub Pages with zero server runtime.
- **No decorative clutter:** Avoid stock photography, generic SaaS marketing blocks, or non-physical visual gimmicks. Visualizations should remain grounded in real equations (e.g., geodesic integration, KaTeX metrics).
- **Respect `.agents/` boundary:** Keep `.agents/` local and gitignored; never serve Pages from repo root (deploy built `dist/` via Actions).

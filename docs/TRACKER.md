# Project Tracker — `anaushakhan.github.io`

> Living status board and one-sentence agent change log for Syed Anausha Bin Zakir Khan's theoretical physics website.

---

## Current Snapshot

| Field | Value |
| --- | --- |
| **Stack** | React `19.3.1`, Vite `8.4.4`, Three.js `0.187.0`, Framer Motion `15.0.3`, KaTeX `0.19.1` |
| **Entry Points** | `index.html` → `src/main.jsx` → `src/App.jsx` + lazy `src/BlackHoleScene.jsx` |
| **Styling** | `src/style.css` (dark navy `#0b1120` / gold `#c9a96e`, Georgia serif, responsive at `1023px`/`767px`/`640px`) |
| **Deployment** | `.github/workflows/deploy.yml` (Node 22, builds `dist/`, deploys to GitHub Pages on `main`) |

---

## Feature & Workstream Status

| Area | Status | Notes / Code Reference |
| --- | --- | --- |
| **React + Vite Migration** | ✅ Done | `package.json`, `vite.config.js` (`base: './'`), `src/main.jsx`, `src/App.jsx` |
| **UI v2 Editorial Layout** | ✅ Done | Split hero, fixed nav (`AK` mark), About, Research grid, Notes list, 3-col footer (`src/App.jsx`, `src/style.css`) |
| **Three.js Black Hole Hero** | ✅ Done | `src/BlackHoleScene.jsx`: RK4 Schwarzschild null geodesics rendered as surface-flush ribbons coupled to the cursor-deformed fabric, ray-marched shadow + lensed starfield, `UnrealBloomPass`, interactive `b` slider (`0.70–1.30 b_c`), KaTeX metric overlay |
| **Accessibility & Reduced Motion** | ✅ Done | Skip link, `MotionConfig reducedMotion="user"`, `useReducedMotion()` static fallback, `role="img"` + `aria-label`, `:focus-visible` outlines |
| **Research Project Cards** | 🟡 Partial | Rendered as `<button type="button">` with `data-project` slugs in `src/App.jsx`; Kramers–Wannier and Berry Phase tiles open detail modals (arXiv:2405.09361 record; author PDF), remaining tiles await detail records |
| **Notes & Expositions** | 🟡 Partial | 5 clickable note buttons in `NOTES` (`src/App.jsx`); QFT and Berry Phase notes open embedded-PDF readers with download buttons, remaining 3 marked `Coming Soon` |
| **Publications** | ⬜ Planned | Footer placeholder acknowledges no publications listed yet |
| **Repo Docs Sync** | ✅ Done | `docs/` created; `README.md` and `AGENTS.md` synced to the React/`src/main.jsx` setup |

---

## Backlog / Next Tasks

- [ ] Implement click-to-open detail view (modal or route) for the 4 `.research-card` buttons using their `data-project` slugs.
- [ ] Author and publish the first technical note under `#notes` with KaTeX derivations and remove its `Coming Soon` label.
- [x] Update `README.md` and `AGENTS.md` to accurately reflect `src/main.jsx`, React, Three.js, Framer Motion, and KaTeX.
- [ ] Run accessibility, contrast, and responsive viewport checks (especially `.bh-metric` vs `.bh-controls` at `<=640px`).

---

## Agent Change Log

> Maintained per `.agents/rules/change-log.md`. **Format:** `- YYYY-MM-DD | <scope/files> — <Single sentence describing the change.>`

- 2026-12-19 | `src/App.jsx`, `public/notes/from-classical-to-quantum-fields.pdf`, `notes/from-classical-to-quantum-fields.tex`, `docs/TRACKER.md` — Published the QFT exposition in its Notes tile reader and pushed the Kramers–Wannier/Berry modals and performance pass to the host site.
- 2026-12-19 | `src/App.jsx`, `docs/TRACKER.md` — Retitled the first Notes entry to “From Classical to Quantum Fields: A Particle First Approach” with a matching description; the LaTeX draft compiled from the handwritten QFT notes is kept with the source notes.
- 2026-12-19 | `src/App.jsx`, `src/style.css`, `public/notes/berry-phase-and-fibre-bundles.pdf`, `docs/TRACKER.md` — Made all Notes rows clickable buttons, added the Berry Phase note (same title/description as its Research tile) with an embedded-PDF reading environment and explicit download button, and filled the Berry Phase research tile from the author's PDF.
- 2026-12-19 | `src/App.jsx`, `src/style.css`, `docs/TRACKER.md` — Added a click-to-open detail modal for the Kramers–Wannier research tile populated from the verified arXiv:2405.09361 record (authors, abstract, subjects, DOI/PDF links), leaving other tiles unchanged.
- 2026-12-19 | `src/BlackHoleScene.jsx` — Performance pass with visuals unchanged: allocation-free RK4, per-ratio geodesic/fate/spaced-curve cache with idle warming, frame-coalesced slider rebuilds, zero-allocation per-frame curve queries, off-screen render-loop pause, and cached pointer rect (critical slider tick 262ms → ~7ms warm).
- 2026-12-18 | `src/BlackHoleScene.jsx` — Replaced floating photon tubes and billboard sprite heads with surface-flush ribbons, a dark contact underlay, and a surface-aligned disc head so trails travel on the deformed fabric.
- 2026-12-18 | `src/BlackHoleScene.jsx` — Coupled photon tubes and sprite heads to the fabric cursor-deformation field (shared shader uniforms plus an exact JS replica) so trails bend toward the cursor mass ahead of the head.
- 2026-12-18 | `src/BlackHoleScene.jsx` — Removed the bluish sky-glow layer (flat shadow-core near-black sky), the photon-ring glow, the fabric surface sheet, the accretion disk shader, and the Keplerian dust by elimination with restore-and-retest verification.
- 2026-12-18 | `README.md`, `AGENTS.md`, `docs/GOAL.md`, `docs/TRACKER.md` — Audited the full tree for dead code (none found in `src/` or CSS), synced stale vanilla/`src/main.js` descriptions to the React setup, and recorded this cleanup and publish in the tracker.
- 2026-12-18 | `src/App.jsx`, `src/style.css`, `src/BlackHoleScene.jsx` — Converted the hero to a centered full-width relativistic Schwarzschild lensing background with frosted-blur controls and cursor-mass spacetime fabric deformation.
- 2026-12-18 | `AGENTS.md`, `.agents/skills/verify-science/SKILL.md`, `.agents/rules/scientific-verification.md`, `.agents/rules/quick-reference.md`, `.agents/ARCHITECTURE.md` — Added a mandatory pre-code scientific verification skill and always-on hard rule enforcing concrete proof, mathematical/literature checks, and a stop-on-gap gate before editing code.
- 2026-12-18 | `docs/*`, `.agents/rules/change-log.md` — Audited the React/Vite and Three.js black-hole codebase to create `docs/DESIGN.md`, `docs/GOAL.md`, and `docs/TRACKER.md` along with an always-on one-sentence agent changelog rule.
- 2026-12-17 | `src/App.jsx`, `src/style.css`, `index.html`, `public/favicon.svg`, `AGENTS.md` (`cb31b7f`) — Converted research tiles into clickable buttons with `data-project` slugs and updated the site monogram and favicon from `MB` to `AK`.
- 2026-12-17 | `package.json`, `vite.config.js`, `src/*`, `.github/workflows/deploy.yml` (`84da6a9`) — Migrated the static site to React and Vite, added Framer Motion UI transitions, configured GitHub Actions Pages deployment, and built an interactive Three.js Schwarzschild black hole with KaTeX metric overlay in the hero.

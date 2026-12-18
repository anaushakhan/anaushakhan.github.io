# Project instructions

Personal website of Syed Anausha Bin Zakir Khan (theoretical physics),
converted from a plain static site to a Vite + React project
(Three.js, Framer Motion, KaTeX).
GitHub Pages user-site repo: `anaushakhan.github.io`.

## Run / build / verify

- Node.js LTS required (developed on Node 26). On this Windows machine
  PowerShell blocks `npm.ps1`, so use `npm.cmd`.
- Install: `npm.cmd install`
- Dev server (Vite only): `npm.cmd run dev` → http://localhost:5173/
- Production build: `npm.cmd run build` → outputs `dist/`
- Preview build: `npm.cmd run preview`
- After any change: run `npm.cmd run build` and confirm HTTP 200 on the
  dev or preview server before reporting success.

## Layout

- `index.html` — page shell and Vite entry point; loads `/src/main.jsx`.
  Site logo text is `AK` in the `.logo` nav element.
- `src/main.jsx` — React entry module; renders `App` and imports the stylesheet.
- `src/App.jsx` — page layout/sections; `src/BlackHoleScene.jsx` — lazy Three.js hero.
- `src/style.css` — all site styles.
- `vite.config.js` — `base: './'` so the build works from any Pages path.
- `.github/workflows/deploy.yml` — builds `dist/` and deploys it to
  GitHub Pages on push to `main`. Pages source must be GitHub Actions.

## Deployment warning

Do NOT push/commit this Vite conversion to `main` and serve Pages from
the repository root — that would break the live site. Either use the
GitHub Actions workflow above (publishes `dist/`), or keep conversion
changes uncommitted locally. The hosted site stays untouched until a
commit is pushed.

## Scientific verification (hard rule)

- **Mandatory pre-code gate:** Before adding or editing any scientific claim, mathematical formula, physical constant, simulation physics, citation, or technical topic in code (including UI copy, KaTeX/LaTeX, shaders, comments, or docs), you MUST load and follow `.agents/skills/verify-science/SKILL.md` (enforced by `.agents/rules/scientific-verification.md`).
- **Concrete proof required:** Verify via concrete proof in user-provided docs/references, or mathematical/dimensional checks plus authoritative literature.
- **Stop on failure or gap:** If any item fails verification, has ambiguous conventions, or lacks concrete proof (e.g., novel/unpublished work), STOP, report the discrepancy or gap, and wait for user correction or explicit override before editing code.

## Agent skills (`.agents/`)

- `.agents/` is a local Google Antigravity "AG Kit" bundle (49 skills in
  `.agents/skills/*/SKILL.md`, plus agents/rules/workflows/hooks/memory).
  It is gitignored: keep it intact on disk, do not edit it unless asked,
  and do not commit it to this public repo.
- OpenCode V2 auto-discovers `.agents/skills` as project-compatibility
  skills, but only when the session working directory is this repo
  (or a subdirectory of it). No global copy in
  `~/.config/opencode/skills` is needed.
- `node_modules/` and `dist/` are gitignored build artifacts.

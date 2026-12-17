# Project instructions

Personal website of Syed Anausha Bin Zakir Khan (theoretical physics),
converted from a plain static site to a vanilla Vite project (no framework).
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

- `index.html` — page markup and Vite entry point; loads `/src/main.js`.
  Site logo text is `MB` in the `.logo` nav element.
- `src/main.js` — entry module; imports the stylesheet.
- `src/style.css` — all site styles (moved unchanged from the original
  static site's `style.css`).
- `vite.config.js` — `base: './'` so the build works from any Pages path.
- `.github/workflows/deploy.yml` — builds `dist/` and deploys it to
  GitHub Pages on push to `main`. Pages source must be GitHub Actions.

## Deployment warning

Do NOT push/commit this Vite conversion to `main` and serve Pages from
the repository root — that would break the live site. Either use the
GitHub Actions workflow above (publishes `dist/`), or keep conversion
changes uncommitted locally. The hosted site stays untouched until a
commit is pushed.

## Agent skills (`.agents/`)

- `.agents/` is a local Google Antigravity "AG Kit" bundle (47 skills in
  `.agents/skills/*/SKILL.md`, plus agents/rules/workflows/hooks/memory).
  It is gitignored: keep it intact on disk, do not edit it unless asked,
  and do not commit it to this public repo.
- OpenCode V2 auto-discovers `.agents/skills` as project-compatibility
  skills, but only when the session working directory is this repo
  (or a subdirectory of it). No global copy in
  `~/.config/opencode/skills` is needed.
- `node_modules/` and `dist/` are gitignored build artifacts.

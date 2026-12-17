# anaushakhan.github.io

Personal site of Syed Anausha Bin Zakir Khan — theoretical physics.
Converted from a plain static site to a [Vite](https://vite.dev) project
(vanilla HTML/CSS/JS, no framework).

## Develop

Requires Node.js LTS (developed/tested with Node 26).

```powershell
npm install
npm run dev      # local dev server with HMR
npm run build    # production build -> dist/
npm run preview  # preview the production build
```

## Layout

- `index.html` — page markup, Vite entry point
- `src/main.js` — entry module (imports the stylesheet)
- `src/style.css` — all site styles (unchanged from the original site)
- `vite.config.js` — `base: './'`, so the build works from any GitHub Pages path

## Deploying to GitHub Pages

`npm run build` outputs `dist/`. Publish that output to GitHub Pages
(e.g. via the `actions/deploy-pages` workflow or by serving the
`dist` contents), rather than the repository root — the root now
contains Vite sources, not the built site.

# anaushakhan.github.io

Personal site of Syed Anausha Bin Zakir Khan — theoretical physics.
Converted from a plain static site to a [Vite](https://vite.dev) + React
project (Three.js, Framer Motion, KaTeX).

## Develop

Requires Node.js LTS (developed/tested with Node 26).

```powershell
npm install
npm run dev      # local dev server with HMR
npm run build    # production build -> dist/
npm run preview  # preview the production build
```

## Layout

- `index.html` — page shell, Vite entry point (loads `/src/main.jsx`)
- `src/main.jsx` — React entry module (renders `App`, imports the stylesheet)
- `src/App.jsx` — page layout/sections; `src/BlackHoleScene.jsx` — lazy Three.js hero
- `src/style.css` — all site styles
- `vite.config.js` — `base: './'`, so the build works from any GitHub Pages path

## Deploying to GitHub Pages

`npm run build` outputs `dist/`. Publish that output to GitHub Pages
(e.g. via the `actions/deploy-pages` workflow or by serving the
`dist` contents), rather than the repository root — the root now
contains Vite sources, not the built site.

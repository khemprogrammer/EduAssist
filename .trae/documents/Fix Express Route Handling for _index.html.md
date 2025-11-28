## Likely Cause
- Express returns “Cannot GET /index.html” when no route or static handler matches. The static mount is correct, but a route order/handler conflict likely intercepts `/index.html` before static. Ensuring explicit handling resolves it.

## Changes to Apply
1. Server routing:
- Consolidate a single handler to serve the home page for `['/', '/index', '/index.html']`:
  - `app.get(['/','/index','/index.html'], (req,res)=> res.sendFile(path.join(rootDir,'public','index.html')))`
- Keep static middleware at the top: `app.use(express.static(path.join(rootDir, 'public')))`, followed by the upload/assets mounts.
- Remove or move any generic catch‑all routes that could intercept `.html` paths (e.g., `app.get('/:alias', ...)`) after explicit page routes.

2. Asset paths verification:
- Ensure `public/index.html` links:
  - CSS: `/css/navbar.css`, `/css/index.css`, `/css/style.css`
  - JS: `/js/navbar.js`, `/js/search.js`

3. Optional CSP tweak:
- Keep the `<meta http-equiv="Content-Security-Policy" ...>` allowing `self`, Google Fonts, Font Awesome CDN, so styles/icons load.

## Verification
- Restart server.
- Load `http://localhost:3000/` and `http://localhost:3000/index.html`.
- DevTools Network should show index plus CSS/JS from `/css/*` and `/js/*`, with 200 responses.
- Confirm no “Cannot GET” responses and that the home content renders correctly.
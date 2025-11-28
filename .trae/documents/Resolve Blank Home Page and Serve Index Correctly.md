## Diagnosis
- The browser shows only `index.html` and `favicon.ico` requests, indicating CSS/JS are not being loaded.
- Previous 404/ENOENT messages suggest `/index.html` was not resolved to `public/index.html` or conflicting routes were intercepting it.
- `public/index.html` contains absolute asset paths (`/css/*`, `/js/*`), so when served correctly, more network requests should appear.

## Fix Steps
1. Route order and cleanup:
- Ensure `app.use(express.static(path.join(rootDir, 'public')))` is at the very top of middleware.
- Remove any catch‑all param routes that may intercept `/index.html` (e.g., `app.get('/:alias', ...)`). Keep only explicit alias routes.
2. Root routes:
- Add a consolidated route: `app.get(['/', '/index', '/index.html'], ...)` that serves `public/index.html` via `sendFile`.
3. Asset paths:
- Confirm `public/index.html` links use `/css/navbar.css`, `/css/index.css`, `/css/style.css` and `/js/navbar.js`, `/js/search.js`.
- Update if any still use legacy paths.
4. CSP noise:
- Add a safe `<meta http-equiv="Content-Security-Policy" ...>` to permit `self`, Google Fonts, and Font Awesome CDN for CSS/fonts (optional, silences extension warnings).
5. Verification:
- Restart server.
- Load `/` and `/index.html`; check Network shows CSS/JS loaded.
- Spot‑check a subpage to ensure extensionless routes continue working.
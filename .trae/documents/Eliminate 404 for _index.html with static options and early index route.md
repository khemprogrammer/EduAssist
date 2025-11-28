## Root Cause
Express returns 404 when no route/static handler matches `/index.html`. A route order mismatch or a handler intercept likely bypasses static serving for `public`.

## Changes
1. Configure static middleware with explicit index:
- `app.use(express.static(path.join(rootDir, 'public'), { index: 'index.html' }))` mounted before routes.
2. Add an early index route (before other routes):
- `app.get('/index.html', (req,res) => res.sendFile(path.join(rootDir,'public','index.html')))`, and keep `['/','/index']` unified.
3. Keep regex fallback for `/*.html` under `public` after explicit routes.
4. No changes to assets; `public/index.html` already references `/css/*` and `/js/*`.

## Verification
- Restart server.
- Test `http://localhost:3000/`, `/index`, and `/index.html` → all return 200.
- DevTools Network shows CSS/JS loaded from `/css/*` and `/js/*`.
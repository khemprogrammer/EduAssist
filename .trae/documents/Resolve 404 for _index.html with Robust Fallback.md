## Findings
- Browser requests to `/index.html` return 404, even though `public/index.html` exists and static middleware is mounted. This indicates a route/middleware mismatch.

## Fix Plan
1. Consolidate home route handling:
- Keep a single handler for `['/','/index','/index.html']` that serves `public/index.html`.

2. Add a safe HTML fallback at end of routes:
- `app.get('/*.html', (req,res,next)=>{ const file=path.basename(req.path); const abs=path.join(rootDir,'public',file); if(fs.existsSync(abs)) return res.sendFile(abs); next(); })`
- This ensures any direct `.html` request under `public` resolves even if static routing is bypassed.

3. Verify static order:
- Confirm `app.use(express.static(path.join(rootDir,'public')))` is mounted before routes.

4. Validate assets:
- Ensure `public/index.html` links point to `/css/*` and `/js/*` (already updated) so styles/scripts load.

5. Verification
- Restart server, test `/`, `/index`, `/index.html`.
- Check DevTools Network for 200s on index and CSS/JS assets.
- Confirm other pages (`/services`, `/experts` etc.) still work.
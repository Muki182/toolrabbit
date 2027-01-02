# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

工具兔 (ToolRabbit) is a single-file static website (`index.html`) providing 20+ client-side browser tools (JSON formatter, password generator, Base64, etc.). The site has no build step or backend. npm is used only for browser tests.

### Running the development server

```bash
# 在仓库根目录执行：
python3 -m http.server 8080
```

Open `http://localhost:8080/` in a browser. All tools run entirely client-side.

### Lint / Test / Build

- **No build step** — the site is a single `index.html` file served as-is.
- **Browser tests** — with Node.js 24, run `npm ci --ignore-scripts`, `npx playwright install chromium`, then `npm test`. The tests serve `index.html` on a temporary loopback port. To use an installed Chrome instead, set `PW_CHANNEL=chrome` and skip the browser download.
- Manually check affected tools that the browser tests do not cover.
- **No linter configured** — use standard HTML/CSS/JS best practices.

### Deployment

GitHub Pages via `.github/workflows/deploy.yml` — pushes to `main` auto-deploy.

### Gotchas

- Some browser APIs (`navigator.clipboard`, `crypto.subtle`) require a secure context (`https://` or `localhost`). Always serve via HTTP server, not `file://`.
- Two tools use external APIs: QR code generation (`api.qrserver.com`) and IP lookup (`api.ipify.org`). These need internet access; all other tools work offline.

# lestari-client

Web back office of **Lestari**, a point of sale for a small shop, built with plain HTML, vanilla JavaScript, Bootstrap 5 and Font Awesome 7 (both from the jsDelivr CDN, latest 5.x / 7.x). No build step, no framework.

The owner uses it to manage the shop: dashboard, products, stock and stock opname, sales, purchases, cash in and out, returns, 12 reports, cashier accounts, and the settings for the store, receipt, payments, discounts, taxes and fees. Screens for several branches appear when the backend has them switched on (`BRANCHES_ENABLED=1`). It has 43 screens in total.

Sales are made in the cashier app and viewed here.

The API contract the backend must implement is in **[ENDPOINTS.md](ENDPOINTS.md)** (185 endpoints, English `snake_case` attributes).

## Run it

1. Point the client at your backend in `js/config.js`:
   ```js
   apiBaseUrl: 'https://api.example.com/api/v1',
   ```
2. Serve the folder with any static web server, e.g. `npx serve .` or `python3 -m http.server 5500`, and open `index.html`.
3. The backend must allow CORS from the client's origin (headers `Authorization`, `Content-Type`, `X-Branch-Id`, `Accept-Language`; expose `Content-Disposition`).

### Deploy with nginx

[`deploy/nginx/lestari.conf`](deploy/nginx/lestari.conf) serves the client and reverse-proxies the backend on one
HTTPS host, so no CORS setup is needed:

| Path | Goes to |
|---|---|
| `/`, `/app.html`, `/js/…` | this folder (e.g. `/var/www/lestari-client`) |
| `/api/…` | lestari-backend on `127.0.0.1:8080` |
| `/uploads/…` | uploaded files (via the backend, or straight from its `UPLOAD_DIR`) |

```bash
sudo mkdir -p /var/www/lestari-client
sudo cp -r index.html app.html js css img /var/www/lestari-client/
sudo cp deploy/nginx/lestari.conf /etc/nginx/conf.d/
sudo cp deploy/nginx/snippets/lestari-proxy.conf /etc/nginx/snippets/
# edit server_name + certificate paths, set apiBaseUrl: '/api/v1' in /var/www/lestari-client/js/config.js
sudo nginx -t && sudo systemctl reload nginx
```

For a local test with the example host name, add `127.0.0.1 backoffice.example.com` to `/etc/hosts` and use a
self-signed certificate (the browser will warn once).

**Getting a 404?**

- `ls /var/www/lestari-client/index.html` — the files must be directly in the `root` folder (not in a subfolder).
- `sudo nginx -T | grep -nE "server_name|root |listen|include"` — check that `lestari.conf` is actually loaded. Debian/Ubuntu
  packages include `conf.d/*.conf`; Homebrew (macOS) includes `servers/*` instead, so copy the file there; the official
  Docker image only includes `conf.d/`.
- Another `server` with `default_server` or the same `server_name` can catch the request first (e.g.
  `sites-enabled/default`).
- `curl -k -I https://backoffice.example.com/` — `Server: nginx` with an HTML 404 page means nginx did not find the file;
  a JSON `{"error":…}` body means the request reached the backend instead.

Run the backend with `PUBLIC_URL=https://<your host>` so upload links point at the same host. The example also
redirects HTTP to HTTPS, sends HSTS and a Content-Security-Policy (only `cdn.jsdelivr.net` is allowed besides the
site itself), gzips text, makes browsers revalidate files on every load (they have no content hashes), hides
`tools/` and dotfiles, and rate-limits `POST /api/v1/auth/login` per IP. If the API lives on another host instead,
drop the `/api/` and `/uploads/` locations, set `apiBaseUrl` to that host, add it to `connect-src` in the CSP and
set the backend's `CORS_ORIGINS` to the client's origin.

### Try it without a backend

```bash
node tools/mock-server.js
```

Opens a static server on `http://localhost:5500/` and a fake API on `http://localhost:8080/api/v1` that answers every documented endpoint with sample data. Sign in with any email and password.

## How it is organised

```
index.html              sign-in page
app.html                application shell (sidebar, top bar, router outlet)
css/app.css             theme on top of Bootstrap (emerald / ivory / charcoal-dark)
js/config.js            API base URL and client settings
js/core/
  registry.js           Lestari.register(...) — every screen is declared here
  api.js                fetch wrapper: bearer token, refresh, X-Branch-Id, Accept-Language, error envelope, downloads
  i18n.js               English / Bahasa Indonesia: I18n.t(), definition translation, language switch
  ui.js                 formatting, toasts, dialogs, schema-driven form builder
  charts.js             dependency-free SVG line/bar charts
js/components/
  crud.js               list + search + filters + tabs + pagination + create/edit/delete/bulk/import/export
  report.js             date range + filters + summary cards + chart + table + export + row detail
  settings.js           GET → form → PUT pages
  actions.js            declarative row/toolbar actions (forms, confirms, uploads, downloads)
js/i18n/id.js           Bahasa Indonesia dictionary (English text → translation)
js/modules/*.js         the features, grouped like the sidebar
js/menu.js              sidebar structure
js/app.js               session, sidebar, branch switcher, notifications badge, hash router
tools/generate-endpoints.js   builds ENDPOINTS.md from the modules (+ --check)
tools/mock-server.js          fake API generated from the same definitions
tools/i18n-check.js           lists English text without a Bahasa Indonesia translation (exit 1 if any)
```

Each screen is a declaration, for example:

```js
Lestari.register({
  kind: 'crud', id: 'taxes', title: 'Taxes', endpoint: '/taxes',
  ops: ['list', 'create', 'read', 'update', 'delete', 'bulk_delete'],
  fields: [
    { key: 'name', label: 'Name', type: 'text', required: true },
    { key: 'rate', label: 'Rate', type: 'percent', required: true },
  ],
});
```

The same declaration renders the screen **and** produces its section of ENDPOINTS.md, so the code and the API documentation cannot drift apart.

## Adding or changing a feature

1. Edit or add a definition in `js/modules/` (and `js/menu.js` for a new screen).
2. Regenerate and verify the docs:
   ```bash
   node tools/generate-endpoints.js --check
   ```
   `--check` fails if any API path called anywhere in `js/` or `index.html` is not documented, or if a screen is missing from the menu.
3. Translate any new text: write it in English, run `node tools/i18n-check.js`, and add the missing entries to
   `js/i18n/id.js`.

## Languages

The back office is available in **English** and **Bahasa Indonesia**.

- Switch with the EN / ID buttons on the sign-in page or *Language* in the profile menu. The choice is kept in
  `localStorage` (`lestari.lang`) and in the account's display settings (`PUT /settings/display {"language": "id"}`),
  so the web client, the Android app and the server all follow it. Without a stored choice the browser language decides.
- Every API request sends `Accept-Language: en|id`; the backend answers error messages, notifications and generated
  files (receipts, exports) in that language.
- English text is the dictionary key. Page definitions are translated once when they are registered, and the shared
  helpers (forms, tables, toasts, dialogs) translate at render time, so declarations stay in plain English:
  ```js
  { key: 'rate', label: 'Rate', type: 'percent' }   // shown as "Tarif" in Bahasa Indonesia
  UI.toast(T('{n} item(s) deleted', { n: 3 }));     // custom code: T = I18n.t, with {placeholders}
  ```
- Status values from the API (`pending`, `approved`, …) are shown through the dictionary too.

## Conventions

- Routes are `app.html#/<page-id>`.
- Session tokens live in `localStorage` (`lestari.token`, `lestari.refresh_token`); the selected branch in `lestari.branch_id`.
- **Optional parts:** a screen, menu group, field or button with `feature: 'branches'` is shown only while `GET /auth/me` answers
  `features.branches: true`, that is while the backend runs with `BRANCHES_ENABLED=1`.
- **Roles:** the back office is for the owner. A cashier who signs in here sees only the screens marked `cashier: true` (profile
  and notifications); the backend refuses everything else. `ownerOnly: true` hides a button or field from cashiers.
- All money is shown in the store currency via `Intl.NumberFormat` (`id-ID`, IDR by default; change in `js/config.js`).

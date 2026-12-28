# Changelog

Notable changes to this project. Versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

The back office now fits one shop run by an owner and cashiers. It needs the `lestari-backend` version with the same changes.

### Removed

- Reset Data: too dangerous for a shop that is open
- Purchases, purchase returns and their reports, and the stock valuation setting, which did nothing
- Customers, customer types, suppliers, payables, receivables and credit sales
- Promotions, loyalty points, commissions, attendance, access rights and support access
- Phone number verification
- Reward missions, billing, plugins, storage, referral, integrations, loans, PPOB, e-catalog, online store, link page and QR order
- Reports: visitors, points, promotions, MDR fees, PPOB and store ratings

### Changed

- A new logo, a cross with a snake around a staff, on the browser tab, the sidebar and the sign-in page, there with the name
- Buttons, menus and charts use the logo's green
- The dark theme is easier to read: buttons, badges and the store's name at the top no longer stay light
- **Deleting asks for a reason.** What is deleted disappears from lists and reports, and stays in the database
- **The activity log shows every change** with its old and new values, for the owner and for each cashier
- Sales and returns show when they happened, also when they were made offline and arrived later
- **Variants have real stock.** Each variant of a product has its own price, cost, SKU, barcode and stock, which sales, returns, stock opname and transfers count. The product list shows them under their product, and lists of products to choose from name each variant
- **Stock can be edited on the product form**, for each variant too, together with its cost and price. That is how goods bought are entered. Sales made while the form is open keep counting
- A product or variant saved without a barcode gets a retail one (EAN-13) for use in the shop, and barcode sheets print it that way
- **Branch screens are hidden** until the backend runs with `BRANCHES_ENABLED=1`
- A shorter menu: products and stock together, and cashier accounts, discounts, taxes, fees and cash drawers under Settings
- Cashiers who sign in here see only their profile and notifications
- The shift report shows cash refunds, expenses, the counted notes and coins, and the reason for a difference
- Shift expenses appear in Cash In & Out, where they cannot be edited or deleted

From 80 to 39 screens and from 332 to 169 endpoints.

## 1.0.0 - 2026-12-26

First release of the Lestari back-office web client.

### Highlights

- **80 screens** covering products, stock, customers, suppliers, sales, purchases, debts, promotions, reports, branches, staff, online orders and billing
- **No build step:** plain HTML, JavaScript and Bootstrap 5, served by any static web server
- **Exports** of lists and reports, with receipts and invoices as PDF
- **Two languages:** English and Bahasa Indonesia, shared with the account's setting in the Android app
- **Documented contract:** `ENDPOINTS.md` lists all 332 endpoints the client uses, generated from the screens themselves
- **Mock API** to try the client without a backend: `node tools/mock-server.js`

### Requirements

- `lestari-backend` v1.0.0
- A current browser with access to `cdn.jsdelivr.net`, which serves Bootstrap and Font Awesome
- Node.js only for the scripts in `tools/`

### Getting started

1. Set `apiBaseUrl` in `js/config.js` to your API address.
2. Serve the folder with any static web server. If the API is on another host, add the client's address to the backend's `CORS_ORIGINS`.
3. For production, `deploy/nginx/lestari.conf` serves the client and the API on one HTTPS host with security headers and a limit on sign-in attempts.

### Known limitations

- Passwords are base64-encoded before they are sent, which is not encryption. Serve the client and the API over HTTPS.
- This is the back office, not a cashier app: sales are viewed here but recorded through the API.

### Works with

`lestari-backend` v1.0.0 (required) and `lestari-mobile` v1.0.0

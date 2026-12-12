# Counter Card

[![Tests](https://github.com/ankitshah692/counter-card/actions/workflows/test.yml/badge.svg)](https://github.com/ankitshah692/counter-card/actions/workflows/test.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A free, private, offline-capable web tool that builds **one tidy printable QR counter sign** for market-stall, craft-fair, and Etsy sellers, food trucks, and small shops.

## What it does

Fill in a short form in your browser and get a single printable sign containing static QR codes for:

- **Venmo**, **Cash App**, **PayPal.Me**, and any other HTTPS payment link (Square, Stripe, etc.)
- **Zelle** as plain text (email or US phone) — plus an optional local Zelle QR image loaded from your bank app via `FileReader` (never uploaded)
- **Google Reviews** link
- **Guest Wi-Fi** (WPA/WPA2, WEP, or open, including hidden networks and special-character escaping)
- Up to 2 **shop or social links** (Instagram, Etsy, website)

All QR codes are generated locally in the browser at error correction level **M** with a 4-module white quiet zone and point directly at your own links, so they never expire and never pass through any server.

Output options:
- **Live preview** side-by-side on desktop (stacked on mobile)
- **Paper sizes**: US Letter full page (default), A4 full page, and Half-letter (two identical signs on one Letter sheet)
- **Themes**: Light, Dark on cream, and Bold color band (all high contrast)
- **Print** (single-page print CSS) and **Download PNG** (300 dpi canvas export)

## Privacy & offline

- Pure static HTML, CSS, and JavaScript — no build step, no backend, no accounts, no analytics, no cookies, no ads, no external fonts, no CDN.
- After loading, the app makes zero network requests.
- Form values stay only in your browser's `localStorage` until you click **Clear my details**.
- Works offline after the first visit via `manifest.webmanifest` and `sw.js`.

## How to run

Open `index.html` directly in any modern browser, or serve the folder with any static HTTP server (required for service worker offline caching):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Running tests

Dev-only dependencies for the QR verification check live in `tests/`:

```bash
npm --prefix tests install
node tests/qr-check.mjs
```

The same check runs on every push and pull request through GitHub Actions (`.github/workflows/test.yml`).

## Vendored library

- `vendor/qrcode.js`: `qrcode-generator` v2.0.4 by Kazuhiko Arase (MIT License, see `vendor/LICENSE`).

## License

MIT License. See `LICENSE`.
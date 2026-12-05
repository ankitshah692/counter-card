# AGENTS.md — Counter Card

## Hard Rules

### Privacy & Offline
- **Static site, no build step**: plain HTML, CSS, and JavaScript only.
- **Zero runtime network traffic**: no backend, no accounts, no analytics, no cookies, no ads, no external fonts, no CDN. After the page loads, the app makes no network requests.
- **No outbound request APIs in runtime code**: do not add outbound network calls, beacons, sockets, or third-party URLs in runtime files (everything outside `tests/` and `docs/`), apart from the seller's own links placed in QR codes and plain links in `support.html`.
- **Vendored QR library**: QR generation runs locally in the browser using the vendored MIT-licensed `qrcode-generator` library in `vendor/` alongside `vendor/LICENSE`.
- **Local storage only**: form entries are saved only in the browser's `localStorage`, and the "Clear my details" button must wipe them completely. Uploaded Zelle QR images are read locally with `FileReader` and never leave the device.
- **Offline support**: keep `manifest.webmanifest` and `sw.js` up to date so the app works offline after the first visit. Bump `CACHE_NAME` in `sw.js` on every change to any cached file, or returning visitors keep the old version.

### Content, Branding & Security
- **No secrets or personal details**: never commit API keys, passwords, tokens, or personal contact details anywhere in the repository.
- **No company logos or brand icons**: never include logos or brand icons for Venmo, PayPal, Cash App, Zelle, Google, or any other third party. Plain text names only.
- **No paid services**: keep everything free and self-contained.

### Git & Branching
- **Never push to `main`**. Always work on and push only to your assigned feature branch.

## Working Agreement

- **Chief of staff (Claude)** reviews and merges pull requests into `main`.
- **Builders** work on their own named branch, follow the brief in `docs/briefs/`, run all verification checks before reporting done, and never push directly to `main`.

## How to Run and Test

### Run locally
- Quick preview: open `index.html` directly in a browser.
- With offline service worker enabled:
  ```bash
  python3 -m http.server 8000
  ```
  Then visit `http://localhost:8000`.

### Run automated QR verification
```bash
npm --prefix tests install
node tests/qr-check.mjs
```

`tests/qr-check.mjs` builds a sign from `tests/sample.json`, renders every QR code (error correction M, 4-module quiet zone) to PNG buffers, and verifies with `jsQR` that every QR decodes verbatim to its expected string (including Wi-Fi payloads with escaped special characters).

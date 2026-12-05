# Counter Card Tasks

## v1 — Done

- [x] Brief saved to `docs/briefs/counter-card-v1.md`
- [x] Static single-page app (`index.html`, `styles.css`, `app.js`) with zero build step and zero runtime network requests
- [x] Form fields: business name & subtitle, Venmo, Cash App, PayPal.Me, Zelle (text-only + optional local `FileReader` bank QR image), other HTTPS payment link, Google review link with GBP hint, Wi-Fi (WPA/WEP/nopass, hidden toggle, special-character escaping, printed-password note), and up to 2 shop/social links
- [x] Validation: `https://` enforcement on URLs, whitespace and leading `@`/`$` stripping on usernames, empty tiles hidden automatically
- [x] Live preview side-by-side on desktop, stacked on mobile (375 px+)
- [x] Paper sizes: US Letter full page (default), A4, and Half-letter (two identical signs on one Letter page)
- [x] Three high-contrast themes: Light, Dark on cream, Bold color band (no third-party logos or brand icons)
- [x] Static QR generation with vendored MIT `qrcode-generator` v2.0.4 (error correction M, dark on white, 4-module quiet zone, >= 38 mm / 1.5 in on full page)
- [x] Optional footer `"Made free with Counter Card"` (on by default, checkbox to remove)
- [x] Single-page Print CSS (`window.print()`) and 300 dpi PNG export via canvas
- [x] Local persistence via `localStorage` with "Clear my details" button
- [x] Offline PWA support (`manifest.webmanifest`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`)
- [x] `privacy.html` and `support.html`
- [x] Automated QR decode verification (`tests/sample.json` + `tests/qr-check.mjs`)
- [x] Repo docs (`README.md`, `AGENTS.md`, `CLAUDE.md`, `docs/TASKS.md`, `docs/LEDGER.md`)

## Ideas for Later (Post-v1)

- **More sign sizes**: 4×6 in, 5×7 in acrylic frame stands, square counter cards, and A5 (two per A4 sheet)
- **Spanish labels**: optional Spanish UI and sign labels ("Escanea para pagar", "Reseñas en Google", "Wi-Fi para clientes")
- **Table-tent fold**: bi-fold / tri-fold counter tent layout with upside-down top half and fold guidelines
- **Custom tile ordering**: drag or move up/down buttons to choose the order of payment apps on the sign
- **Export/import JSON backup**: save and reload a local `.json` file to move sign details between devices without any server

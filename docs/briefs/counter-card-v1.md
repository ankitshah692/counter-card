BRIEF — Counter Card v1 (free web tool)

Who it's for: market-stall, craft-fair and Etsy sellers, food trucks and small shops who take Venmo, Cash App, PayPal and Zelle and want one tidy sign on the counter.

The one job: in the browser, the seller fills in a short form and gets ONE printable sign that holds a QR code for each payment app they use, their Google review link and their Wi-Fi, each with a plain-text label and handle under it. The codes are plain static QR codes that point straight at the seller's own link, so they never expire and never pass through any server.

Form fields (all optional except business name; hide empty tiles on the sign):
- Business name (big title) and a short line under it (e.g. "Scan to pay. Thank you!").
- Venmo username -> https://venmo.com/u/<username> (strip a leading @).
- Cash App $cashtag -> https://cash.app/$<cashtag> (accept with or without $).
- PayPal.Me name -> https://paypal.me/<name>.
- Zelle: email or US phone shown as TEXT ONLY (Zelle has no public link). Optional: the seller can pick the Zelle QR image saved from their bank app; it is read with FileReader and placed on the sign; it never leaves the device.
- Any other payment link (Square, Stripe, etc.): label + https URL.
- Google review link: https URL, with a one-line hint on how to get it from Google Business Profile.
- Wi-Fi: network name, password, security (WPA/WPA2, WEP, none), "hidden network" checkbox. Encode as WIFI:T:<WPA|WEP|nopass>;S:<ssid>;P:<password>;H:<true|false>;; and backslash-escape \ ; , : " in SSID and password. Show a note that the password will be printed on the sign.
- Instagram / Etsy shop / website: label + https URL (up to 2).
- Validate: URLs must start with https://; usernames lose spaces and leading @ or $.

Sign output:
- Live preview next to the form (stacks on a phone).
- Sizes: US Letter full page (default), A4, and half-letter (two identical signs on one Letter page).
- Layout: title on top, then a grid of tiles (QR + label + handle text). QR codes at least 1.5 in / 38 mm wide on full page, error correction level M, dark on white, quiet zone kept.
- Three simple themes (light, dark-on-cream, bold color band), high contrast only.
- Text labels only: do NOT use any company logos or brand icons (Venmo, PayPal, Cash App, Zelle, Google). Plain names are fine.
- Small footer "Made free with Counter Card" on the sign, ON by default with a checkbox to remove it.
- Buttons: Print (window.print with print CSS so only the sign prints and fits one page) and Download PNG (draw the sign to a canvas at 300 dpi).

Privacy and offline (hard rules):
- Static site, no build step: plain HTML, CSS and JavaScript. No backend, no accounts, no analytics, no cookies, no ads, no external fonts, no CDN. After the page loads, the app makes NO network requests.
- QR generation runs in the browser with a vendored MIT-licensed library (e.g. qrcode-generator by Kazuhiko Arase) saved in vendor/ with its LICENSE file.
- Form values are saved only in this browser's localStorage so the seller can come back and edit; a "Clear my details" button wipes them.
- Works offline after the first visit: add manifest.webmanifest and a small service worker (sw.js) that caches the app's own files.
- privacy.html: one short page saying nothing is collected, nothing leaves the device, details stay in the browser until cleared. support.html: what it does, how to print, contact via GitHub issues on this repo.

Files to create:
- index.html, styles.css, app.js, sw.js, manifest.webmanifest, icons/ (simple generated icon, 192 and 512 px), vendor/ (QR library + LICENSE), privacy.html, support.html, README.md (what it is, how to run: open index.html or any static server; MIT license).
- AGENTS.md: rules (the privacy/offline hard rules above, no secrets, no logos, push only to the named branch, never main), how to run and test, and a short working agreement: the chief of staff (Claude) reviews and merges; builders work on their own branch.
- CLAUDE.md with one line: Follow AGENTS.md in this folder.
- docs/TASKS.md (v1 done items + ideas for later: more sign sizes, Spanish labels, table-tent fold).
- docs/LEDGER.md: name check for "Counter Card" (2026-12-05, by Claude): no App Store or Google Play app found with that exact name in a web search; the only US trademark record found, serial 78125563 (card-game equipment, class 28), is dead since 2003; a live search at tmsearch.uspto.gov is still to do; name pending Ankit's approval.
- tests/: a Node script (node tests/qr-check.mjs, dev-only dependency allowed, e.g. jsQR plus a PNG/canvas helper) that builds a sign from tests/sample.json and checks that every QR decodes to exactly the expected string, including the Wi-Fi string with special characters.

Out of scope for v1: payment processing, accounts, dynamic or short-link QR codes, any server, custom domain, App Store app, translations, any paid tool.

Done check (report pass/fail for each):
1. node tests/qr-check.mjs passes: every QR on the sample sign decodes to its exact expected string.
2. Search of the runtime files (everything except tests/ and docs/) finds no fetch(, XMLHttpRequest, WebSocket, sendBeacon, analytics or third-party URLs, apart from the seller's own links placed in QR codes and the plain text links in support.html.
3. With the browser offline after one visit, the page loads, the form works and Print works.
4. Print preview fits the sign on one page for Letter, A4 and half-letter (two per page).
5. Page works at 375 px width (phone) and on desktop; all form fields have labels; text contrast at least 4.5:1.
6. No keys, passwords, tokens or personal contact details anywhere in the repo.
7. List of files changed, and which QR library and version you vendored.

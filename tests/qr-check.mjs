import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

const jsQR = require('jsqr');
const { PNG } = require('pngjs');
const qrcode = require('../vendor/qrcode.js');
const app = require('../app.js');

function renderMatrixToPngBuffer(matrix, modulePixels = 8) {
  const totalModules = matrix.moduleCount + matrix.quietZone * 2;
  const size = totalModules * modulePixels;
  const png = new PNG({ width: size, height: size });

  // Fill white background (includes 4-module quiet zone)
  png.data.fill(255);

  for (let r = 0; r < matrix.moduleCount; r++) {
    for (let c = 0; c < matrix.moduleCount; c++) {
      if (!matrix.isDark(r, c)) continue;
      const startX = (c + matrix.quietZone) * modulePixels;
      const startY = (r + matrix.quietZone) * modulePixels;
      for (let dy = 0; dy < modulePixels; dy++) {
        for (let dx = 0; dx < modulePixels; dx++) {
          const x = startX + dx;
          const y = startY + dy;
          const idx = (size * y + x) << 2;
          png.data[idx] = 0;
          png.data[idx + 1] = 0;
          png.data[idx + 2] = 0;
          png.data[idx + 3] = 255;
        }
      }
    }
  }

  return PNG.sync.write(png);
}

function decodePngBuffer(pngBuffer) {
  const decodedPng = PNG.sync.read(pngBuffer);
  const result = jsQR(
    new Uint8ClampedArray(decodedPng.data),
    decodedPng.width,
    decodedPng.height
  );
  return result ? result.data : null;
}

const samplePath = path.join(__dirname, 'sample.json');
const sample = JSON.parse(fs.readFileSync(samplePath, 'utf8'));

const model = app.buildSignModel(sample);

assert.equal(model.isValid, true, `Sample model should be valid, got errors: ${JSON.stringify(model.errors)}`);
assert.ok(model.zelleTextOnly, 'Zelle without uploaded QR image must render as text-only');
assert.equal(model.zelleTextOnly.handle, 'payments@oakandclover.example');
assert.equal(
  model.tiles.some((tile) => tile.id === 'zelle'),
  false,
  'Zelle text-only must not generate a QR code tile'
);

const expectedPayloads = {
  venmo: 'https://venmo.com/u/oakandclover',
  cashApp: 'https://cash.app/$oakandclover',
  paypal: 'https://paypal.me/oakandclover',
  otherPayment: 'https://square.link/u/oakandclover',
  googleReview: 'https://g.page/r/oakandclover/review',
  wifi: 'WIFI:T:WPA;S:Oak\\\\Clover\\;Guest\\,Wi\\:Fi\\"1;P:P@ss\\\\word\\;1\\,2\\:3\\"!;H:true;;',
  extraLink1: 'https://instagram.com/oakandclover',
  extraLink2: 'https://oakandclover.etsy.com'
};

const qrTiles = model.tiles.filter((tile) => tile.type === 'qr');
assert.equal(
  qrTiles.length,
  Object.keys(expectedPayloads).length,
  `Expected ${Object.keys(expectedPayloads).length} QR tiles, got ${qrTiles.length}`
);

// Verify physical QR size on full-page Letter/A4 meets >= 38 mm (1.5 in) minimum
const fullPageLayout = app.getGridLayout(qrTiles.length, false);
assert.ok(
  fullPageLayout.qrMm >= 38,
  `Expected full-page QR size >= 38 mm, got ${fullPageLayout.qrMm} mm`
);

console.log(`Checking ${qrTiles.length} QR codes from tests/sample.json (full-page QR size: ${fullPageLayout.qrMm} mm):`);

for (const tile of qrTiles) {
  const expected = expectedPayloads[tile.id];
  assert.ok(expected !== undefined, `Unexpected tile id: ${tile.id}`);

  const matrix = app.createQrMatrix(tile.payload, qrcode);
  assert.equal(matrix.quietZone, 4, 'Quiet zone must be 4 modules');

  const pngBuffer = renderMatrixToPngBuffer(matrix, 8);
  const decoded = decodePngBuffer(pngBuffer);

  assert.equal(
    decoded,
    expected,
    `Decoded QR mismatch for ${tile.id}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(decoded)}`
  );

  console.log(`  PASS  ${tile.label} (${tile.id}) -> ${decoded}`);
}

// Additional validation & normalization edge-case checks
assert.equal(app.normalizeUsername('  @@My Shop  '), 'MyShop');
assert.equal(app.normalizeUsername('$$CashTag'), 'CashTag');
assert.equal(app.isValidHttpsUrl('https://example.com/pay'), true);
assert.equal(app.isValidHttpsUrl('http://example.com/pay'), false);
assert.equal(app.isValidHttpsUrl('javascript:alert(1)'), false);

// Cash App without leading $ and open Wi-Fi network
const openWifiModel = app.buildSignModel({
  businessName: 'Test Stall',
  cashApp: 'plaincash',
  wifiSsid: 'Free:WiFi;Open',
  wifiPassword: 'ignored-password',
  wifiSecurity: 'nopass',
  wifiHidden: false
});
assert.equal(openWifiModel.isValid, true);

const cashAppTile = openWifiModel.tiles.find((t) => t.id === 'cashApp');
const openWifiTile = openWifiModel.tiles.find((t) => t.id === 'wifi');
assert.equal(
  decodePngBuffer(renderMatrixToPngBuffer(app.createQrMatrix(cashAppTile.payload, qrcode), 8)),
  'https://cash.app/$plaincash'
);
assert.equal(
  decodePngBuffer(renderMatrixToPngBuffer(app.createQrMatrix(openWifiTile.payload, qrcode), 8)),
  'WIFI:T:nopass;S:Free\\:WiFi\\;Open;P:;H:false;;'
);

// Non-https URLs must fail validation and not produce QR tiles
const invalidModel = app.buildSignModel({
  businessName: 'Test Stall',
  googleReviewUrl: 'http://insecure.example/review',
  extraLink1Url: 'not-a-url'
});
assert.equal(invalidModel.isValid, false);
assert.ok(invalidModel.errors.googleReviewUrl);
assert.ok(invalidModel.errors.extraLink1Url);
assert.equal(invalidModel.tiles.length, 0);

console.log('  PASS  Edge cases (normalization, nopass Wi-Fi, https validation)');
console.log('ALL QR CHECKS PASSED');

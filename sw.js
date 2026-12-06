'use strict';

// Bump this on EVERY change to any cached file, or visitors keep the old version.
const CACHE_NAME = 'counter-card-v3';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './vendor/qrcode.js',
  './privacy.html',
  './support.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

const BASE_URL = new URL('./', self.location);
const ASSET_URLS = new Set(ASSETS.map((path) => new URL(path, BASE_URL).href));
const INDEX_URL = new URL('./index.html', BASE_URL).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  url.search = '';
  url.hash = '';

  const isKnownAsset = ASSET_URLS.has(url.href);
  const isBaseWithoutSlash =
    url.origin === BASE_URL.origin &&
    url.pathname + '/' === BASE_URL.pathname;

  if (!isKnownAsset && !isBaseWithoutSlash) {
    return;
  }

  // Network first, so phones get updates right away; cache is the offline fallback.
  const cacheKey = isBaseWithoutSlash ? INDEX_URL : url.href;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
        }
        return response;
      })
      .catch(() => caches.match(cacheKey).then((cached) => {
        if (cached) return cached;
        if (event.request.mode === 'navigate') return caches.match(INDEX_URL);
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      }))
  );
});

/* アヴェニス手帳のオフライン用。アプリのファイルと、レシート読み取りで使うCDNだけを保存する。 */
const CACHE = 'avenis-techou-v9';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './sns_scooters.json',
  './icons/orange.svg', './icons/orange-192.png', './icons/orange-512.png',
  './icons/mint.svg', './icons/mint-192.png', './icons/mint-512.png',
  './icons/badge.svg', './icons/badge-192.png', './icons/badge-512.png',
  './icons/mono.svg', './icons/mono-192.png', './icons/mono-512.png',
  './icons/bicycle.svg', './icons/bicycle-192.png', './icons/bicycle-512.png',
  './icons/kei.svg', './icons/kei-192.png', './icons/kei-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

function ocrUpstream(url) {
  const path = url.pathname;
  const coreAt = path.indexOf('/ocr-proxy/core/');
  if (coreAt >= 0) {
    return 'https://cdn.jsdelivr.net/npm/tesseract.js-core@v5.1.1/' + path.slice(coreAt + '/ocr-proxy/core/'.length) + url.search;
  }
  if (path.endsWith('/ocr-proxy/worker.min.js')) {
    return 'https://cdn.jsdelivr.net/npm/tesseract.js@v5.1.1/dist/worker.min.js';
  }
  if (path.endsWith('/ocr-proxy/tessdata/jpn.traineddata.gz')) {
    return 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/jpn/4.0.0_best_int/jpn.traineddata.gz';
  }
  if (path.endsWith('/ocr-proxy/tessdata/eng.traineddata.gz')) {
    return 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz';
  }
  return '';
}

async function sameOriginBody(response) {
  const headers = new Headers(response.headers);
  return new Response(await response.arrayBuffer(), { status: response.status, statusText: response.statusText, headers });
}
async function networkFirst(req, upstream) {
  const cache = await caches.open(CACHE);
  try {
    const fetched = await fetch(upstream || req);
    const fresh = upstream ? await sameOriginBody(fetched) : fetched;
    if (fresh && fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (err) {
    const cached = await caches.match(req);
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(networkFirst(req));
    return;
  }
  const upstream = ocrUpstream(url);
  if (upstream) {
    event.respondWith(networkFirst(req, upstream));
    return;
  }
  if (url.origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE);
        cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (err) {
      const cached = await caches.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        return (await caches.match('./index.html')) || (await caches.match('./'));
      }
      throw err;
    }
  })());
});

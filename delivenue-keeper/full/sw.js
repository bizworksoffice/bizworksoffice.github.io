// 旧アプリのオフラインキャッシュを解除する。利用者の記録（localStorage / IndexedDB）は消さない。
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.filter(function (key) {
      return key.indexOf('avenis-techou-full-') === 0 || key.indexOf('delivenue-full-tiles-') === 0;
    }).map(function (key) { return caches.delete(key); }));
    await self.clients.claim();
  })());
});
// fetch は処理せず、常にネットワークから移転ページを取得する。

/* 旧「アヴェニス手帳」（ルート）のサービスワーカーを外すためのファイル。
   旧アプリ自身のキャッシュ avenis-techou-v9 だけを消し、自分自身を解除する。
   Delivenue Keeper のキャッシュ（avenis-techou-v14〜v17、delivenue-tiles-v1）には触らない。
   localStorage / IndexedDB には一切触らない（avenis-techou-v1 は Delivenue Keeper の実データ）。 */
const OLD_APP_CACHES = ['avenis-techou-v9'];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await Promise.all(OLD_APP_CACHES.map((name) => caches.delete(name)));
      await self.registration.unregister();
    })()
  );
});

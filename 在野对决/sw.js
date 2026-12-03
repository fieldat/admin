/* 在野对决 —— 素材离线缓存 Service Worker
   策略：cache-first（预载过的资源秒开），未命中再走网络，网络失败回退缓存。
   Range 请求（音频拖动）直接放行，避免返回 200 整体内容导致播放异常。 */
var CACHE = 'ydjz-v1';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;              // 音频分段请求交给网络
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;        // 站外资源不接管

  e.respondWith(
    caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok && res.type === 'basic') {
            c.put(req, res.clone());
          }
          return res;
        });
      });
    }).catch(function () {
      return fetch(req);
    })
  );
});

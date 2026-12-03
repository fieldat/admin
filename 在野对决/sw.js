/* 在野对决 —— 素材缓存 Service Worker
   · HTML 文档：network-first（改版立刻生效，断网时回退缓存）
   · 静态素材：cache-first（预载过的资源秒开）
   · Range 请求（音频拖动）直接放行，避免返回 200 整体内容导致播放异常 */
var CACHE = 'ydjz-v2';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;

  var isDoc = req.mode === 'navigate' ||
              req.destination === 'document' ||
              /\.html?$/i.test(url.pathname);

  if (isDoc) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('login.html');
        });
      })
    );
    return;
  }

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

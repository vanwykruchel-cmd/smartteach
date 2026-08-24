/* ==========================================================================
   SmartTeach — service worker

   SmartTeach deliberately does NOT let a child play while the device is
   offline; app.js puts a friendly "you are offline" screen over everything
   until the connection returns.

   So this worker is not here to make the app usable offline. It is here so
   that the app SHELL still loads when the connection drops, which is what
   makes that friendly screen possible — without it the tablet would show the
   browser's own error page instead, which means nothing to a child. It also
   makes every launch after the first one close to instant.

   BUMP `VERSION` whenever any file below changes, or returning devices will
   keep serving the old copy from their cache.
   ========================================================================== */
var VERSION = 'smartteach-v1';

var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/art.js',
  './assets/js/curriculum.js',
  './assets/js/store.js',
  './assets/js/engine.js',
  './assets/js/planner.js',
  './assets/js/audio.js',
  './assets/js/confetti.js',
  './assets/js/play.js',
  './assets/js/assess.js',
  './assets/js/grownup.js',
  './assets/js/app.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSION)
      /* One missing file must not fail the whole install, or the app silently
         never becomes offline-capable. */
      .then(function (cache) {
        return Promise.all(SHELL.map(function (url) {
          return cache.add(url).catch(function () { return null; });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === VERSION ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);

  /* Google Fonts: use the cached copy first so the app opens instantly and
     still works offline, refreshing quietly in the background. */
  if (url.hostname.indexOf('fonts.g') === 0 || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var live = fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
          return res;
        }).catch(function () { return hit; });
        return hit || live;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        /* offline and not cached — hand back the app shell so a navigation
           still lands somewhere sensible rather than a browser error page */
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});

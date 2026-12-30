/* Modo Foco · service worker: la app funciona sin conexión y se actualiza sola. */
var VERSION = 'mf-app-v4';
var SHELL = [
  "/app",
  "/app/config.js",
  "/app/contenido/diario.json",
  "/app/css/cine.css",
  "/app/js/uso.js",
  "/app/js/diario.js",
  "/app/js/pantallas.js",
  "/app/js/sos.js",
  "/app/contenido/sos.json",
  "/cine.js",
  "/video/horizonte-v.jpg",
  "/video/banco-v.jpg",
  "/video/cena-v.jpg",
  "/video/noche-v.jpg",
  "/video/manos-h.jpg",
  "/video/horizonte-h.jpg",
  "/app/contenido/alternativas.json",
  "/app/contenido/bonus_ia.json",
  "/app/contenido/descubre.json",
  "/app/contenido/emails.json",
  "/app/contenido/faq.json",
  "/app/contenido/guia.json",
  "/app/contenido/mecanismos.json",
  "/app/contenido/momentos.json",
  "/app/contenido/reto3.json",
  "/app/contenido/retos.json",
  "/app/contenido/test.json",
  "/app/contenido/textos.json",
  "/app/css/app.css",
  "/app/css/marca.css",
  "/app/fonts/Inter-Regular.woff2",
  "/app/fonts/Inter-SemiBold.woff2",
  "/app/fonts/InterDisplay-Black.woff2",
  "/app/img/favicon.svg",
  "/app/img/icono-180.png",
  "/app/img/icono-192.png",
  "/app/img/icono-512.png",
  "/app/img/simbolo.svg",
  "/app/js/app.js",
  "/app/js/canvas.js",
  "/app/js/data.js",
  "/app/js/fallback.js",
  "/app/js/router.js",
  "/app/js/store.js",
  "/app/js/ui.js",
  "/app/manifest.json"
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
/* Red primero (para coger siempre lo último) y caché si no hay conexión. */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then(function (res) {
    if (res && res.status === 200 && res.type === 'basic') { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || (req.mode === 'navigate' ? caches.match('/app') : Response.error());
    });
  }));
});

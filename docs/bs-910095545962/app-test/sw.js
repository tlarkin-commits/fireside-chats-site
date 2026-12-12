/* Fireside Chats Band app service worker. Scope = this folder ONLY (never / , /showtime , /board). Bump VERSION to roll out an update. */
var VERSION = "v5";
var CACHE = "fc-band-" + VERSION;
var SHELL = [
  "./", "./board/", "./admin/", "./songbook/", "./gallery/", "./app.css", "./app.js",
  "./manifest-launcher.webmanifest", "./board/manifest.webmanifest", "./admin/manifest.webmanifest", "./songbook/manifest.webmanifest", "./gallery/manifest.webmanifest",
  "./icons/launcher/icon-192.png", "./icons/board/icon-192.png", "./icons/admin/icon-192.png", "./icons/songbook/icon-192.png", "./icons/gallery/icon-192.png",
  "/clips/songs.js", "/clips/tonight.js", "/bs-910095545962/tabs.js",
  "/fonts/BebasNeue-normal-400.woff2", "/img/logo.png", "/favicon.svg",
  "/bs-910095545962/songbook/book.enc.json"
];
var NETWORK_FIRST_MS = 3500;

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("fc-band-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("message", function (e) { if (e.data === "SKIP_WAITING") self.skipWaiting(); });

function store(req, res) {
  if (res && res.ok && res.type === "basic") { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
  return res;
}
function networkFirst(req, nav) {
  return new Promise(function (resolve) {
    var done = false;
    function fallback() {
      return caches.match(req, { ignoreSearch: !!nav }).then(function (hit) { return hit || null; });
    }
    var timer = setTimeout(function () { fallback().then(function (hit) { if (hit && !done) { done = true; resolve(hit); } }); }, NETWORK_FIRST_MS);
    fetch(req).then(function (res) { clearTimeout(timer); if (!done) { done = true; resolve(store(req, res)); } else store(req, res); })
      .catch(function () { clearTimeout(timer); fallback().then(function (hit) { if (!done) { done = true; resolve(hit || Response.error()); } }); });
  });
}
function staleWhileRevalidate(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(req, { cache: "no-cache" }).then(function (res) { return store(req, res); }).catch(function () { return null; });
    return hit || net.then(function (r) { return r || Response.error(); });
  });
}
function cacheFirst(req) {
  return caches.match(req).then(function (hit) { return hit || fetch(req).then(function (res) { return store(req, res); }); });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // Backend traffic (Apps Script is cross-origin) and anything with an action param is never touched: straight to network, never cached.
  if (url.origin !== self.location.origin || url.searchParams.has("action")) return;
  if (/book\.enc\.json$/.test(url.pathname)) { e.respondWith(staleWhileRevalidate(req)); return; }
  if (req.mode === "navigate") { e.respondWith(networkFirst(req, true)); return; }
  if (/\.(woff2|png|svg|jpg|jpeg|webp|ico)$/.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
  e.respondWith(networkFirst(req, false));
});

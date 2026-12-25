/* Service Worker — Offline Shell Cache untuk PWA PPDI PK Kecamatan Cihaurbeuti */
const CACHE_NAME = "ppdi-chb-v15";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css",
  "./assets/logo-ppdi.png",
  "./assets/logo-ppdi.jpg",
  "./assets/icon-ppdi-512.png",
  "./assets/wallpaper-corner.jpg",
  "./js/qrcode.js",
  "./js/charts.js",
  "./js/seed.js",
  "./js/store.js",
  "./js/cloud.js",
  "./js/pages-core.js",
  "./js/pages-ops.js",
  "./js/pages-admin.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) =>
      cached || fetch(event.request).then((resp) => {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return resp;
      }).catch(() => caches.match("./index.html"))
    )
  );
});

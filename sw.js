/* Service Worker — Network-First Shell Cache untuk PWA PPDI PK Kecamatan Cihaurbeuti */
const CACHE_NAME = "ppdi-chb-v19";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css?v=19",
  "./assets/logo-ppdi.png",
  "./assets/logo-ppdi.jpg",
  "./assets/icon-ppdi-512.png",
  "./assets/wallpaper-corner.jpg",
  "./js/qrcode.js?v=19",
  "./js/charts.js?v=19",
  "./js/seed.js?v=19",
  "./js/store.js?v=19",
  "./js/cloud.js?v=19",
  "./js/pages-core.js?v=19",
  "./js/pages-ops.js?v=19",
  "./js/pages-admin.js?v=19",
  "./js/app.js?v=19"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  // Jangan cache request lintas domain (mis. API Supabase)
  if (reqUrl.origin !== self.location.origin) return;

  // Network-first agar pembaruan versi selalu sinkron; fallback ke cache saat offline
  event.respondWith(
    fetch(event.request)
      .then((resp) => {
        if (resp && resp.ok && resp.type === "basic") {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return resp;
      })
      .catch(() =>
        caches.match(event.request).then((cached) => {
          if (cached) return cached;
          if (event.request.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        })
      )
  );
});

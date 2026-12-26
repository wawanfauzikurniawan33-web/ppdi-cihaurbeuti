/* Service Worker — Network-First Shell Cache untuk PWA PPDI PK Kecamatan Cihaurbeuti */
const CACHE_NAME = "ppdi-chb-v26";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/styles.css?v=26",
  "./assets/logo-ppdi.png",
  "./assets/logo-ppdi.jpg",
  "./assets/icon-ppdi-512.png",
  "./assets/wallpaper-corner.jpg",
  "./js/qrcode.js?v=26",
  "./js/charts.js?v=26",
  "./js/seed.js?v=26",
  "./js/store.js?v=26",
  "./js/cloud.js?v=26",
  "./js/pages-core.js?v=26",
  "./js/pages-ops.js?v=26",
  "./js/pages-admin.js?v=26",
  "./js/app.js?v=26"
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

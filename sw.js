const CACHE_NAME = "gyogyszer-ora-v11.1";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./schedule.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./css/main.css",
  "./css/themes.css",
  "./css/testMode.css",
  "./js/app.js",
  "./js/config.js",
  "./js/timeService.js",
  "./js/scheduleService.js",
  "./js/scheduleEngine.js",
  "./js/uiRenderer.js",
  "./js/kioskGuard.js",
  "./js/telemetryService.js",
  "./js/testMode.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  const isSameOrigin = url.origin === self.location.origin;
  const isLucideCdn = url.hostname === "unpkg.com";

  // Sem böngésző-bővítményhez, sem GitHub API-hoz, sem Google-höz nem nyúlunk
  if (!isSameOrigin && !isLucideCdn) return;

  event.respondWith(
    fetch(isSameOrigin ? event.request.url : event.request, isSameOrigin ? { cache: "no-cache" } : undefined)
      .then((response) => {
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});

const CACHE_NAME = "car-buddy-offline-v2-5-0";
const PRECACHE_URLS = [
  "/",
  "/scan/",
  "/systems/",
  "/repairs/",
  "/live/",
  "/garage/",
  "/setup/",
  "/get/",
  "/manifest.webmanifest",
  "/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // NEVER intercept iOS .mobileconfig profiles or Android .apk/.ipa downloads.
  // iOS Safari requires direct network delivery of application/x-apple-aspen-config
  // to open the native Configuration Profile Installer.
  if (
    url.pathname.startsWith("/install/") ||
    url.pathname.startsWith("/downloads/") ||
    /\.(mobileconfig|apk|ipa)$/i.test(url.pathname)
  ) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});

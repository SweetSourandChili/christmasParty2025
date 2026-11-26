// Minimal safe service worker for KIKI '27 PWA installability.
// Never caches /api/*, auth sessions, or mutations so live backend stays 100% synced.
const CACHE_NAME = "kiki27-shell-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Network-first pass-through; only fallback gracefully if offline
  event.respondWith(
    fetch(req).catch(() => caches.match(req))
  );
});

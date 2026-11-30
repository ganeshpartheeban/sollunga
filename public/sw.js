// Minimal offline shell for weak hospital wifi: caches the patient page and the static build
// files. API responses are never cached (they hold patient data). Network first, so a working
// connection always shows the latest build; the cache only answers when the network fails.
const CACHE = "sollunga-v2";
const SHELL = ["/", "/patient"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  if (e.request.headers.get("rsc") || e.request.headers.get("next-router-prefetch")) return;
  const cacheable = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/fonts/") || SHELL.includes(url.pathname);
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && cacheable) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((m) => m || (e.request.mode === "navigate" ? caches.match("/patient") : undefined)))
  );
});

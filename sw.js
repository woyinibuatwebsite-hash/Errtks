// Xen AI service worker — cache shell agar bisa dibuka offline.
const CACHE = "xen-ai-anime-bugfix100";
const SHELL = ["/", "/index.html", "/style.css", "/app.js", "/manifest.json", "/icon.svg", "/avatar.svg", "/404.html"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.pathname.startsWith("/api/")) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put("/index.html", copy));
      return r;
    }).catch(() => caches.match("/index.html")));
    return;
  }
  // Network-first untuk aset shell agar update langsung terpakai,
  // cache hanya cadangan offline (sebelumnya cache-first = versi lama nyangkut).
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && url.origin === location.origin) {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return r;
  }).catch(() => caches.match(e.request)));
});

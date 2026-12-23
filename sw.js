// Xen AI service worker — Premium 200, network-first, cache hanya cadangan offline.
const CACHE = "xen-ai-premium200";
const SHELL = ["/", "/index.html", "/style.css", "/app.js", "/manifest.json", "/icon.svg", "/avatar.svg", "/404.html"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) =>
    Promise.allSettled(SHELL.map((u) => c.add(u)))
  ).then(() => self.skipWaiting()));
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
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put("/index.html", copy)).catch(() => {}); }
      return r;
    }).catch(() => caches.match("/index.html").then((m) => m || caches.match("/404.html"))));
    return;
  }
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && url.origin === location.origin) {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
    }
    return r;
  }).catch(() => caches.match(e.request).then((m) => m || new Response("", { status: 504 }))));
});

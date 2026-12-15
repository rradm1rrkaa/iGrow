// Офлайн для зала: статика и экран тренировки открываются без сети.
const STATIC = "igrow-static-v1", PAGES = "igrow-pages-v1";

self.addEventListener("install", (e) => e.waitUntil(caches.open(STATIC).then((c) => c.add("/offline.html")).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== STATIC && k !== PAGES).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;

  if (request.mode === "navigate") {
    // Экран входа значит, что пользователь сменился: личные страницы из кэша убираем
    if (url.pathname.startsWith("/auth/")) e.waitUntil(caches.delete(PAGES));
    e.respondWith(fetch(request).then((res) => {
      if (url.pathname === "/workout" && res.ok && !res.redirected) {
        const copy = res.clone();
        e.waitUntil(caches.open(PAGES).then((c) => c.put("/workout", copy)));
      }
      return res;
    }).catch(async () => (url.pathname === "/workout" && (await caches.match("/workout"))) || (await caches.match("/offline.html")) || Response.error()));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/exercises/img/")) {
    e.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(STATIC).then((c) => c.put(request, copy))); }
      return res;
    })));
  }
});

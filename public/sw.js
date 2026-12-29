// Met en cache uniquement les fichiers statiques du site. Jamais les données de l'espace pro.
const CACHE = "lf-v1";
const BASE = ["/hors-ligne.html", "/icone.svg", "/icone-192.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => caches.match("/hors-ligne.html")));
  } else if (u.pathname.startsWith("/_next/static/") || BASE.includes(u.pathname)) {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((n) => {
      if (n.ok) { const c = n.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); }
      return n;
    })));
  }
});
